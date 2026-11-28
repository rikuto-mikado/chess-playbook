import { memo, useMemo } from "react";
import type { Side } from "../../types";
import { materialBalance, type CapturablePiece } from "../../lib/material";
import { PieceSvg } from "./pieces";

const NAMES: Record<CapturablePiece, string> = { q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

/**
 * Fixed-height strip showing the pieces `side` is up and its net material lead.
 * Render one above the board (side at the top) and one below (side at the bottom).
 */
function MaterialBarImpl({ fen, side }: { fen: string; side: Side }) {
  const balance = useMemo(() => materialBalance(fen), [fen]);
  const { captured, advantage } = balance[side];
  const opp: Side = side === "w" ? "b" : "w";
  const label = `${side === "w" ? "White" : "Black"}: ${
    captured.length ? `up ${captured.map((t) => NAMES[t]).join(", ")}` : "no material lead"
  }${advantage ? ` (+${advantage})` : ""}`;

  return (
    <div className="flex h-6 items-center gap-1.5 px-2 sm:px-0.5" aria-label={label} title={label}>
      <span
        className={`h-2.5 w-2.5 shrink-0 rounded-full ring-1 ${side === "w" ? "bg-zinc-100 ring-zinc-400" : "bg-zinc-900 ring-zinc-500"}`}
        aria-hidden="true"
      />
      <span className="flex min-w-0 items-center overflow-hidden" aria-hidden="true">
        {captured.map((t, i) => (
          <span
            key={i}
            className={`h-[18px] w-[18px] shrink-0 opacity-90 ${i > 0 && captured[i - 1] === t ? "-ml-2.5" : i > 0 ? "ml-0.5" : ""}`}
          >
            <PieceSvg color={opp} type={t} />
          </span>
        ))}
      </span>
      {advantage > 0 && <span className="text-xs font-semibold tabular-nums text-zinc-400">+{advantage}</span>}
    </div>
  );
}

export const MaterialBar = memo(MaterialBarImpl);
