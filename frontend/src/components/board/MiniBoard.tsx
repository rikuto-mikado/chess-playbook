import { memo, useMemo } from "react";
import type { Side } from "../../types";
import { piecesFromFen } from "../../lib/chess";
import { squareToXY } from "./boardGeometry";
import { PieceSvg } from "./pieces";
import { useSettings, type BoardThemeId } from "../../hooks/useSettings";

/** Lightweight, non-interactive board preview (checkerboard via CSS gradient). */
function MiniBoardImpl({
  fen,
  orientation = "w",
  className = "",
  theme,
}: {
  fen: string;
  orientation?: Side;
  className?: string;
  theme?: BoardThemeId;
}) {
  const { settings } = useSettings();
  const pieces = useMemo(() => piecesFromFen(fen), [fen]);
  return (
    <div
      className={`board-theme-${theme ?? settings.boardTheme} relative aspect-square w-full overflow-hidden rounded-md ${className}`}
      style={{
        background: "repeating-conic-gradient(var(--sq-light) 0 25%, var(--sq-dark) 0 50%) 0 0 / 25% 25%",
      }}
      aria-hidden="true"
    >
      {pieces.map((p) => {
        const { x, y } = squareToXY(p.square, orientation);
        return (
          <div key={p.square} className="absolute h-[12.5%] w-[12.5%]" style={{ left: `${x * 12.5}%`, top: `${y * 12.5}%` }}>
            <PieceSvg color={p.color} type={p.type} />
          </div>
        );
      })}
    </div>
  );
}

export const MiniBoard = memo(MiniBoardImpl);
