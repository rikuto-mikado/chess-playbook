import { FILES } from "../../lib/chess";
import type { Side } from "../../types";

/** Column/row (0..7, top-left origin) of a square for the given orientation. */
export function squareToXY(square: string, orientation: Side): { x: number; y: number } {
  const f = FILES.indexOf(square[0] as (typeof FILES)[number]);
  const r = Number(square[1]) - 1;
  return orientation === "w" ? { x: f, y: 7 - r } : { x: 7 - f, y: r };
}

export function xyToSquare(x: number, y: number, orientation: Side): string | null {
  if (x < 0 || x > 7 || y < 0 || y > 7) return null;
  const f = orientation === "w" ? x : 7 - x;
  const r = orientation === "w" ? 7 - y : y;
  return `${FILES[f]}${r + 1}`;
}

/** Ordered list of squares as rendered (row-major from the top-left). */
export function orderedSquares(orientation: Side): string[] {
  const out: string[] = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) out.push(xyToSquare(x, y, orientation)!);
  return out;
}
