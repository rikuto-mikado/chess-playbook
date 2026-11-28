import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { DrillExercise } from "../types";
import {
  attemptMove,
  expectedFrom,
  initDrill,
  playOpponentReply,
  requestHint,
  type DrillState,
} from "../lib/drill";
import { applySan } from "../lib/chess";
import { playSound, soundForSan } from "../lib/sound";
import { useSettings } from "./useSettings";

const REPLY_DELAY_MS = 550;

export interface DrillRunner {
  drill: DrillExercise;
  state: DrillState;
  flash: string[];
  hintSquare: string | null;
  showHintArrows: boolean;
  onMove: (from: string, to: string, promotion?: string) => void;
  hint: () => void;
  restart: () => void;
  revealSolution: () => void;
  revealed: boolean;
  /**
   * Solution replay (only once the drill is complete): the ply being inspected,
   * 0 = initial position, n = after the n-th move of `state.history`; null = live position.
   */
  viewPly: number | null;
  setViewPly: (ply: number | null) => void;
  /** Position/last move to render: the inspected ply, or the live drill position. */
  boardFen: string;
  boardLastMove: { from: string; to: string } | null;
}

export function useDrillRunner(drill: DrillExercise, onSolved: (drillId: string, clean: boolean) => void): DrillRunner {
  const { settings } = useSettings();
  const [state, setState] = useState<DrillState>(() => initDrill(drill));
  const [flash, setFlash] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const [viewPly, setViewPlyState] = useState<number | null>(null);
  const viewPlyRef = useRef<number | null>(null);
  const recorded = useRef(false);
  const timer = useRef<number | undefined>(undefined);

  const restart = useCallback(() => {
    window.clearTimeout(timer.current);
    recorded.current = false;
    setRevealed(false);
    viewPlyRef.current = null;
    setViewPlyState(null);
    setFlash([]);
    setState(initDrill(drill));
  }, [drill]);

  useEffect(() => {
    restart();
  }, [restart]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Auto-play opponent replies.
  useEffect(() => {
    if (state.status !== "opponent") return;
    timer.current = window.setTimeout(() => {
      const next = playOpponentReply(drill, stateRef.current);
      stateRef.current = next;
      setState(next);
      const reply = next.history[next.history.length - 1];
      if (settings.sound && reply) playSound(soundForSan(reply.san));
    }, REPLY_DELAY_MS);
    return () => window.clearTimeout(timer.current);
  }, [state.status, state.stepIndex, drill, settings.sound]);

  // Record completion once.
  useEffect(() => {
    if (state.status === "complete" && !recorded.current && !revealed) {
      recorded.current = true;
      onSolved(drill.id, state.mistakes === 0 && state.hintsUsed === 0);
      if (settings.sound) window.setTimeout(() => playSound("success"), 140);
    }
  }, [state.status, state.mistakes, state.hintsUsed, drill.id, onSolved, revealed, settings.sound]);

  const onMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      const { state: next, result } = attemptMove(drill, stateRef.current, from, to, promotion);
      if (result === "illegal") return;
      if (result === "wrong") {
        setFlash([from, to]);
        window.setTimeout(() => setFlash([]), 650);
        if (settings.sound) playSound("error");
      } else if (settings.sound) {
        const played = next.history[stateRef.current.history.length];
        playSound(played ? soundForSan(played.san) : "move");
      }
      stateRef.current = next;
      setState(next);
    },
    [drill, settings.sound],
  );

  const revealSolution = useCallback(() => {
    // Play through the remaining solution instantly.
    window.clearTimeout(timer.current);
    setRevealed(true);
    setState((s) => {
      let fen = s.fen;
      let last = s.lastMove;
      const history = [...s.history];
      let startStep = s.stepIndex;
      if (s.status === "opponent") {
        const reply = drill.solutionLine[s.stepIndex].opponentReplySan;
        if (reply) {
          const r = applySan(fen, reply);
          history.push({ san: r.san, by: "opponent", fenAfter: r.fen });
          fen = r.fen;
          last = { from: r.from, to: r.to };
        }
        startStep += 1;
      }
      if (s.status === "complete") return s;
      for (let i = startStep; i < drill.solutionLine.length; i++) {
        const st = drill.solutionLine[i];
        const m = applySan(fen, st.san);
        history.push({ san: m.san, by: "player", fenAfter: m.fen });
        fen = m.fen;
        last = { from: m.from, to: m.to };
        if (st.opponentReplySan) {
          const r = applySan(fen, st.opponentReplySan);
          history.push({ san: r.san, by: "opponent", fenAfter: r.fen });
          fen = r.fen;
          last = { from: r.from, to: r.to };
        }
      }
      const finalExpl = drill.solutionLine[drill.solutionLine.length - 1].explanation;
      return {
        ...s,
        fen,
        history,
        lastMove: last,
        status: "complete",
        stepIndex: drill.solutionLine.length - 1,
        feedback: { kind: "info", text: `Solution shown. ${finalExpl ?? ""}`.trim() },
      };
    });
  }, [drill]);

  const complete = state.status === "complete";
  const ply = complete && viewPly !== null ? Math.max(0, Math.min(viewPly, state.history.length)) : null;

  const setViewPly = useCallback(
    (next: number | null) => {
      const s = stateRef.current;
      if (s.status !== "complete") return;
      const clamped = next === null ? null : Math.max(0, Math.min(next, s.history.length));
      const from = viewPlyRef.current ?? s.history.length;
      const to = clamped ?? s.history.length;
      if (settings.sound && to === from + 1 && s.history[to - 1]) playSound(soundForSan(s.history[to - 1].san));
      const value = clamped === s.history.length ? null : clamped;
      viewPlyRef.current = value;
      setViewPlyState(value);
    },
    [settings.sound],
  );

  const replay = useMemo(() => {
    if (ply === null) return null;
    if (ply === 0) return { fen: drill.initialFen, lastMove: null };
    const before = ply === 1 ? drill.initialFen : state.history[ply - 2].fenAfter;
    const m = applySan(before, state.history[ply - 1].san);
    return { fen: m.fen, lastMove: { from: m.from, to: m.to } };
  }, [ply, drill.initialFen, state.history]);

  return {
    drill,
    state,
    flash,
    hintSquare: state.hintLevel >= 2 ? expectedFrom(drill, state) : null,
    showHintArrows: state.hintLevel >= 1,
    onMove,
    hint: () => setState((s) => requestHint(drill, s)),
    restart,
    revealSolution,
    revealed,
    viewPly: ply,
    setViewPly,
    boardFen: replay?.fen ?? state.fen,
    boardLastMove: replay ? replay.lastMove : state.lastMove,
  };
}
