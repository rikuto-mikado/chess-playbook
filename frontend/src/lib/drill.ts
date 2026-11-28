/**
 * Pure drill state machine (no React). The UI feeds user moves in and renders the state.
 */
import type { DrillExercise } from "../types";
import { applySan, isCheckmate, normalizeSan, tryMove } from "./chess";

export type DrillStatus = "playing" | "opponent" | "complete";

export interface DrillHistoryEntry {
  san: string;
  by: "player" | "opponent";
  fenAfter: string;
}

export interface DrillState {
  fen: string;
  stepIndex: number;
  status: DrillStatus;
  history: DrillHistoryEntry[];
  lastMove: { from: string; to: string } | null;
  mistakes: number;
  hintsUsed: number;
  hintLevel: 0 | 1 | 2; // 0 = none, 1 = text hint, 2 = text + arrows/from-square
  feedback: { kind: "info" | "correct" | "wrong" | "done"; text: string } | null;
}

export function initDrill(drill: DrillExercise): DrillState {
  return {
    fen: drill.initialFen,
    stepIndex: 0,
    status: "playing",
    history: [],
    lastMove: null,
    mistakes: 0,
    hintsUsed: 0,
    hintLevel: 0,
    feedback: { kind: "info", text: drill.prompt },
  };
}

export type AttemptResult = "correct" | "wrong" | "illegal";

/**
 * Evaluate a player move. A move is accepted when it matches the expected SAN,
 * or when the expected move is checkmate and the player's move also mates.
 */
export function attemptMove(
  drill: DrillExercise,
  state: DrillState,
  from: string,
  to: string,
  promotion?: string,
): { state: DrillState; result: AttemptResult } {
  if (state.status !== "playing") return { state, result: "illegal" };
  const step = drill.solutionLine[state.stepIndex];
  const played = tryMove(state.fen, from, to, promotion);
  if (!played) return { state, result: "illegal" };

  const expected = applySan(state.fen, step.san);
  const matches =
    normalizeSan(played.san) === normalizeSan(expected.san) ||
    (step.alternatives ?? []).some((alt) => normalizeSan(alt) === normalizeSan(played.san)) ||
    (isCheckmate(expected.fen) && isCheckmate(played.fen));

  if (!matches) {
    return {
      result: "wrong",
      state: {
        ...state,
        mistakes: state.mistakes + 1,
        feedback: { kind: "wrong", text: `${played.san} isn't the move here. Try again${step.hint ? " — use a hint if you're stuck." : "."}` },
      },
    };
  }

  const history = [...state.history, { san: played.san, by: "player" as const, fenAfter: played.fen }];
  const isLast = state.stepIndex === drill.solutionLine.length - 1;
  const hasReply = Boolean(step.opponentReplySan);
  const explanation = step.explanation ?? (isCheckmate(played.fen) ? "Checkmate!" : "Correct!");

  return {
    result: "correct",
    state: {
      ...state,
      fen: played.fen,
      history,
      lastMove: { from: played.from, to: played.to },
      hintLevel: 0,
      status: hasReply ? "opponent" : isLast ? "complete" : "playing",
      stepIndex: hasReply || isLast ? state.stepIndex : state.stepIndex + 1,
      feedback: { kind: isLast && !hasReply ? "done" : "correct", text: explanation },
    },
  };
}

/** Auto-play the opponent's scripted reply for the current step. */
export function playOpponentReply(drill: DrillExercise, state: DrillState): DrillState {
  if (state.status !== "opponent") return state;
  const step = drill.solutionLine[state.stepIndex];
  if (!step.opponentReplySan) return state;
  const reply = applySan(state.fen, step.opponentReplySan);
  const isLast = state.stepIndex === drill.solutionLine.length - 1;
  return {
    ...state,
    fen: reply.fen,
    history: [...state.history, { san: reply.san, by: "opponent", fenAfter: reply.fen }],
    lastMove: { from: reply.from, to: reply.to },
    status: isLast ? "complete" : "playing",
    stepIndex: isLast ? state.stepIndex : state.stepIndex + 1,
    feedback: isLast
      ? { kind: "done", text: state.feedback?.text ?? "Drill complete!" }
      : state.feedback,
  };
}

export function requestHint(drill: DrillExercise, state: DrillState): DrillState {
  if (state.status !== "playing") return state;
  const step = drill.solutionLine[state.stepIndex];
  const level = (Math.min(2, state.hintLevel + 1) as 1 | 2);
  const fromSq = applySan(state.fen, step.san).from;
  const text =
    level === 1
      ? step.hint ?? "Look for the most forcing move: checks, captures, threats."
      : `${step.hint ? step.hint + " " : ""}The piece on ${fromSq} is the one to move.`;
  return {
    ...state,
    hintLevel: level,
    hintsUsed: state.hintsUsed + (state.hintLevel < level ? 1 : 0),
    feedback: { kind: "info", text },
  };
}

/** The from-square of the expected move (used for hint level 2 highlighting). */
export function expectedFrom(drill: DrillExercise, state: DrillState): string | null {
  if (state.status !== "playing") return null;
  return applySan(state.fen, drill.solutionLine[state.stepIndex].san).from;
}

/** Reveal the full solution as a list of SAN moves (with replies). */
export function solutionSans(drill: DrillExercise): string[] {
  const out: string[] = [];
  for (const s of drill.solutionLine) {
    out.push(s.san);
    if (s.opponentReplySan) out.push(s.opponentReplySan);
  }
  return out;
}
