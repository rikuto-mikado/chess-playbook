/**
 * Piece artwork: the classic "cburnett" SVG set (Colin M.L. Burnett, BSD/GPL/GFDL),
 * as packaged (MIT) by react-chessboard. We only consume the SVG render functions.
 */
import { defaultPieces } from "react-chessboard";
import type { Side } from "../../types";

export type PieceType = "p" | "n" | "b" | "r" | "q" | "k";

export function PieceSvg({ color, type }: { color: Side; type: PieceType }) {
  const key = `${color}${type.toUpperCase()}`;
  const render = defaultPieces[key];
  return render ? render({ svgStyle: { width: "100%", height: "100%", display: "block" } }) : null;
}
