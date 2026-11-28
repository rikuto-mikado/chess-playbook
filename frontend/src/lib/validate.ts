/**
 * Content validation used by the integrity test-suite (and available for dev tooling).
 * Re-derives every position from scratch with chess.js — never trusts stored FENs.
 */
import { Chess } from "chess.js";
import type { DrillExercise, MoveNode, PlaybookLesson } from "../types";
import { chainToArray } from "./moveTree";
import { isSquare, sideToMove, stripAnnotation } from "./chess";

export const CHECKMATE_TAG = "checkmate";

function loadFen(fen: string): Chess | null {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}

function sameFen(a: string, b: string): boolean {
  return a.trim() === b.trim();
}

export function validateSequence(seq: MoveNode[], startFen: string, where: string, errors: string[]): string | null {
  let fen = startFen;
  for (const node of seq) {
    const here = `${where} › ${node.id} (${node.san})`;
    if (!loadFen(node.fen)) errors.push(`${here}: stored FEN does not load: ${node.fen}`);
    const chess = loadFen(fen);
    if (!chess) return null;
    let after: string;
    try {
      const m = chess.move(stripAnnotation(node.san));
      after = chess.fen();
      if (m.san !== stripAnnotation(node.san)) errors.push(`${here}: SAN not canonical (chess.js: ${m.san})`);
    } catch {
      errors.push(`${here}: illegal move from ${fen}`);
      return null;
    }
    if (!sameFen(after, node.fen)) errors.push(`${here}: FEN mismatch. expected ${after}, stored ${node.fen}`);
    for (const a of node.arrows ?? []) {
      if (!isSquare(a.from) || !isSquare(a.to)) errors.push(`${here}: bad arrow ${a.from}-${a.to}`);
    }
    for (const h of node.highlights ?? []) {
      if (!isSquare(h.square)) errors.push(`${here}: bad highlight ${h.square}`);
    }
    for (const v of node.variations ?? []) {
      validateSequence(chainToArray(v), fen, `${here} [var]`, errors);
    }
    fen = after;
  }
  return fen;
}

export function validateDrill(drill: DrillExercise, where: string, requireMate: boolean, errors: string[]): void {
  const here = `${where} › drill ${drill.id}`;
  const chess = loadFen(drill.initialFen);
  if (!chess) {
    errors.push(`${here}: initialFen does not load: ${drill.initialFen}`);
    return;
  }
  if (sideToMove(drill.initialFen) !== drill.playerSide) {
    errors.push(`${here}: playerSide ${drill.playerSide} is not the side to move`);
  }
  if (drill.solutionLine.length === 0) errors.push(`${here}: empty solution`);
  drill.solutionLine.forEach((step, i) => {
    if (step.alternatives?.length && i < drill.solutionLine.length - 1) {
      errors.push(`${here}: step ${i + 1} has alternatives but only the final step may (later steps would desync)`);
    }
    for (const alt of step.alternatives ?? []) {
      const probe = new Chess(chess.fen());
      try {
        probe.move(stripAnnotation(alt));
        if (step.opponentReplySan) probe.move(stripAnnotation(step.opponentReplySan));
      } catch {
        errors.push(`${here}: step ${i + 1} alternative "${alt}" (or the scripted reply after it) is illegal`);
      }
    }
    for (const [san, who] of [
      [step.san, "player"],
      [step.opponentReplySan, "opponent"],
    ] as const) {
      if (!san) continue;
      try {
        chess.move(stripAnnotation(san));
      } catch {
        errors.push(`${here}: step ${i + 1} ${who} move "${san}" illegal in ${chess.fen()}`);
        return;
      }
    }
    if (!step.opponentReplySan && i < drill.solutionLine.length - 1) {
      errors.push(`${here}: step ${i + 1} has no opponent reply but is not the final step`);
    }
    if (chess.isGameOver() && i < drill.solutionLine.length - 1) {
      errors.push(`${here}: game over before the solution ends`);
    }
  });
  for (const a of drill.arrowsOnHint ?? []) {
    if (!isSquare(a.from) || !isSquare(a.to)) errors.push(`${here}: bad hint arrow`);
  }
  if (requireMate && !chess.isCheckmate()) errors.push(`${here}: solution must end in checkmate`);
}

export function validateLesson(lesson: PlaybookLesson): string[] {
  const errors: string[] = [];
  const where = `lesson ${lesson.id}`;
  if (!loadFen(lesson.initialFen)) {
    errors.push(`${where}: initialFen does not load`);
    return errors;
  }
  const end = validateSequence(lesson.mainLine, lesson.initialFen, where, errors);
  const requireMate = lesson.tags.includes(CHECKMATE_TAG);
  if (requireMate && end && !new Chess(end).isCheckmate()) {
    errors.push(`${where}: tagged "${CHECKMATE_TAG}" but main line does not end in checkmate`);
  }
  if (lesson.drills.length === 0) errors.push(`${where}: needs at least one drill`);
  for (const d of lesson.drills) validateDrill(d, where, requireMate, errors);
  if (lesson.category === "opening" && !lesson.ecoCode && !lesson.tags.includes("principles")) {
    errors.push(`${where}: opening lessons need an ecoCode`);
  }
  return errors;
}
