/**
 * Material accounting derived purely from a FEN (no React).
 *
 * Captured pieces are shown as the net imbalance per piece type (lichess style):
 * if White has one knight more than Black, White's bar shows a black knight. This
 * stays meaningful for composed endgame positions that never started from move 1,
 * and handles promotions naturally.
 */
import type { Side } from "../types";
import { piecesFromFen } from "./chess";

export type CapturablePiece = "q" | "r" | "b" | "n" | "p";

export const PIECE_VALUES: Record<CapturablePiece, number> = { q: 9, r: 5, b: 3, n: 3, p: 1 };
const ORDER: CapturablePiece[] = ["q", "r", "b", "n", "p"];

export interface SideMaterial {
  /** Opponent piece types this side is up, most valuable first (one entry per piece). */
  captured: CapturablePiece[];
  /** Net material advantage in pawns (0 when not ahead). */
  advantage: number;
}

export type MaterialBalance = Record<Side, SideMaterial>;

export function materialBalance(fen: string): MaterialBalance {
  const counts: Record<Side, Record<CapturablePiece, number>> = {
    w: { q: 0, r: 0, b: 0, n: 0, p: 0 },
    b: { q: 0, r: 0, b: 0, n: 0, p: 0 },
  };
  for (const p of piecesFromFen(fen)) {
    if (p.type !== "k") counts[p.color][p.type]++;
  }
  const out: MaterialBalance = { w: { captured: [], advantage: 0 }, b: { captured: [], advantage: 0 } };
  let score = 0; // positive = White ahead
  for (const t of ORDER) {
    const diff = counts.w[t] - counts.b[t];
    score += diff * PIECE_VALUES[t];
    const side: Side = diff > 0 ? "w" : "b";
    for (let i = 0; i < Math.abs(diff); i++) out[side].captured.push(t);
  }
  if (score > 0) out.w.advantage = score;
  if (score < 0) out.b.advantage = -score;
  return out;
}
