import { Chess, type Move, type Square } from "chess.js";
import type { Side } from "../types";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"] as const;
export const RANKS = ["1", "2", "3", "4", "5", "6", "7", "8"] as const;

export interface PlacedPiece {
  square: string;
  color: Side;
  type: "p" | "n" | "b" | "r" | "q" | "k";
}

export interface AppliedMove {
  fen: string;
  san: string;
  from: string;
  to: string;
  promotion?: string;
}

/** Strip annotation glyphs (!, ?) from a SAN string. Check/mate markers are kept. */
export function stripAnnotation(san: string): string {
  return san.replace(/[!?]+$/, "");
}

/** Normalize SAN for comparisons: remove annotations and check/mate markers. */
export function normalizeSan(san: string): string {
  return stripAnnotation(san).replace(/[+#]$/, "");
}

export function isValidFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

/** Apply a SAN move to a FEN. Throws a descriptive error when the move is illegal. */
export function applySan(fen: string, san: string): AppliedMove {
  const chess = new Chess(fen);
  let move: Move;
  try {
    move = chess.move(stripAnnotation(san));
  } catch {
    throw new Error(`Illegal move "${san}" in position ${fen}`);
  }
  return { fen: chess.fen(), san: move.san, from: move.from, to: move.to, promotion: move.promotion };
}

/** Try a from/to move (from the board UI). Returns null when illegal. */
export function tryMove(fen: string, from: string, to: string, promotion = "q"): AppliedMove | null {
  const chess = new Chess(fen);
  try {
    const move = chess.move({ from, to, promotion });
    return { fen: chess.fen(), san: move.san, from: move.from, to: move.to, promotion: move.promotion };
  } catch {
    return null;
  }
}

export function isPromotionMove(fen: string, from: string, to: string): boolean {
  const chess = new Chess(fen);
  return chess
    .moves({ square: from as Square, verbose: true })
    .some((m) => m.to === to && m.promotion !== undefined);
}

export interface LegalTarget {
  to: string;
  capture: boolean;
}

export function legalTargets(fen: string, from: string): LegalTarget[] {
  const chess = new Chess(fen);
  const moves = chess.moves({ square: from as Square, verbose: true });
  const seen = new Map<string, LegalTarget>();
  for (const m of moves) {
    if (!seen.has(m.to)) seen.set(m.to, { to: m.to, capture: m.isCapture() || m.isEnPassant() });
  }
  return [...seen.values()];
}

export function sideToMove(fen: string): Side {
  return fen.split(" ")[1] === "b" ? "b" : "w";
}

export function fullMoveNumber(fen: string): number {
  return Number(fen.split(" ")[5] ?? "1") || 1;
}

export function piecesFromFen(fen: string): PlacedPiece[] {
  const chess = new Chess(fen);
  const out: PlacedPiece[] = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell) out.push({ square: cell.square, color: cell.color, type: cell.type });
    }
  }
  return out;
}

export function pieceAt(fen: string, square: string): PlacedPiece | null {
  const chess = new Chess(fen);
  const p = chess.get(square as Square);
  return p ? { square, color: p.color, type: p.type } : null;
}

/** Square of the king currently in check, if any. */
export function checkedKingSquare(fen: string): string | null {
  const chess = new Chess(fen);
  if (!chess.inCheck()) return null;
  const turn = chess.turn();
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell && cell.type === "k" && cell.color === turn) return cell.square;
    }
  }
  return null;
}

export type GameStatus = "checkmate" | "stalemate" | "draw" | "check" | "normal";

export function gameStatus(fen: string): GameStatus {
  const chess = new Chess(fen);
  if (chess.isCheckmate()) return "checkmate";
  if (chess.isStalemate()) return "stalemate";
  if (chess.isInsufficientMaterial()) return "draw";
  if (chess.inCheck()) return "check";
  return "normal";
}

export function isCheckmate(fen: string): boolean {
  return new Chess(fen).isCheckmate();
}

/** Compare piece placement + side to move (ignores move counters). */
export function samePosition(a: string, b: string): boolean {
  return a.split(" ").slice(0, 2).join(" ") === b.split(" ").slice(0, 2).join(" ");
}

export function squareColor(square: string): "light" | "dark" {
  const f = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const r = Number(square[1]) - 1;
  return (f + r) % 2 === 0 ? "dark" : "light";
}

export function isSquare(s: string): boolean {
  return /^[a-h][1-8]$/.test(s);
}
