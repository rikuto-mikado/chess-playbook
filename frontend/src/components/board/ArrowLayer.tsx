import type { BoardArrow, SquareHighlight, Side } from "../../types";
import { squareToXY } from "./boardGeometry";

export const ARROW_COLORS: Record<BoardArrow["color"], string> = {
  green: "#16a34a",
  red: "#dc2626",
  blue: "#2563eb",
  yellow: "#ca8a04",
};

const HEAD = 0.42;
const WIDTH = 0.15;

function arrowPath(ax: number, ay: number, bx: number, by: number): { shaft: string; head: string } {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  const ux = dx / len;
  const uy = dy / len;
  const ex = bx - ux * HEAD;
  const ey = by - uy * HEAD;
  const px = -uy;
  const py = ux;
  const head = [
    `${bx},${by}`,
    `${ex + px * HEAD * 0.62},${ey + py * HEAD * 0.62}`,
    `${ex - px * HEAD * 0.62},${ey - py * HEAD * 0.62}`,
  ].join(" ");
  return { shaft: `M${ax + ux * 0.18},${ay + uy * 0.18} L${ex},${ey}`, head };
}

function ArrowShape({ arrow, orientation, index }: { arrow: BoardArrow; orientation: Side; index: number }) {
  const a = squareToXY(arrow.from, orientation);
  const b = squareToXY(arrow.to, orientation);
  const ax = a.x + 0.5,
    ay = a.y + 0.5,
    bx = b.x + 0.5,
    by = b.y + 0.5;
  const color = ARROW_COLORS[arrow.color];
  const adx = Math.abs(b.x - a.x);
  const ady = Math.abs(b.y - a.y);
  const isKnight = (adx === 1 && ady === 2) || (adx === 2 && ady === 1);
  if (isKnight) {
    // L-shaped arrow: long leg first, then the short leg.
    const cx = adx === 2 ? bx : ax;
    const cy = adx === 2 ? ay : by;
    const leg = arrowPath(cx, cy, bx, by);
    const sx = Math.sign(cx - ax) || 0;
    const sy = Math.sign(cy - ay) || 0;
    return (
      <g key={index} opacity={0.82}>
        <path
          d={`M${ax + sx * 0.18},${ay + sy * 0.18} L${cx},${cy} L${leg.shaft.split("L")[1]}`}
          stroke={color}
          strokeWidth={WIDTH}
          fill="none"
          strokeLinejoin="round"
        />
        <polygon points={leg.head} fill={color} />
      </g>
    );
  }
  const p = arrowPath(ax, ay, bx, by);
  return (
    <g opacity={0.82}>
      <path d={p.shaft} stroke={color} strokeWidth={WIDTH} strokeLinecap="butt" fill="none" />
      <polygon points={p.head} fill={color} />
    </g>
  );
}

export function ArrowLayer({ arrows, orientation }: { arrows: BoardArrow[]; orientation: Side }) {
  if (arrows.length === 0) return null;
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      {arrows.map((a, i) => (
        <ArrowShape key={`${a.from}${a.to}${a.color}${i}`} arrow={a} orientation={orientation} index={i} />
      ))}
    </svg>
  );
}

export const HIGHLIGHT_BG: Record<SquareHighlight["color"], string> = {
  green: "rgba(34,197,94,0.42)",
  red: "rgba(239,68,68,0.48)",
  blue: "rgba(59,130,246,0.45)",
  yellow: "rgba(234,179,8,0.5)",
};
