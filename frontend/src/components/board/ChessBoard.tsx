import { memo, useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { BoardArrow, Side, SquareHighlight } from "../../types";
import {
  checkedKingSquare,
  isPromotionMove,
  legalTargets,
  piecesFromFen,
  sideToMove,
  type LegalTarget,
} from "../../lib/chess";
import { useSettings } from "../../hooks/useSettings";
import { ArrowLayer, HIGHLIGHT_BG } from "./ArrowLayer";
import { orderedSquares, squareToXY, xyToSquare } from "./boardGeometry";
import { PieceSvg, type PieceType } from "./pieces";

export interface ChessBoardProps {
  fen: string;
  orientation: Side;
  arrows?: BoardArrow[];
  highlights?: SquareHighlight[];
  lastMove?: { from: string; to: string } | null;
  /** Which side may be moved by the user. `null` disables interaction. */
  movable?: Side | "both" | null;
  /** Called with a legal move. Return value is ignored; the parent owns the position. */
  onMove?: (from: string, to: string, promotion?: string) => void;
  /** Squares to flash (e.g. a wrong drill attempt). */
  flashSquares?: string[];
  /** Square to pulse as a hint. */
  hintSquare?: string | null;
  /** Animate the last move's piece sliding in. */
  animateLastMove?: boolean;
  ariaLabel?: string;
}

interface DragState {
  from: string;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  /** Touch drags lift the piece above the finger so it stays visible. */
  touch: boolean;
}

/** Touch-drag ergonomics: lift the piece above the fingertip and enlarge it. */
const TOUCH_LIFT = 0.45;
const TOUCH_SCALE = 1.25;
const MOUSE_SCALE = 1.08;

const PROMO_PIECES: PieceType[] = ["q", "n", "r", "b"];

function ChessBoardImpl({
  fen,
  orientation,
  arrows = [],
  highlights = [],
  lastMove = null,
  movable = null,
  onMove,
  flashSquares = [],
  hintSquare = null,
  animateLastMove = false,
  ariaLabel = "Chess board",
}: ChessBoardProps) {
  const { settings } = useSettings();
  const boardRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [promotion, setPromotion] = useState<{ from: string; to: string } | null>(null);
  const [focusSq, setFocusSq] = useState<string | null>(null);
  const tapRef = useRef<{ moveTo: string | null; wasSelected: boolean }>({ moveTo: null, wasSelected: false });
  const draggedMoveRef = useRef(false);

  const pieces = useMemo(() => piecesFromFen(fen), [fen]);
  const pieceMap = useMemo(() => new Map(pieces.map((p) => [p.square, p])), [pieces]);
  const turn = sideToMove(fen);
  const checkSq = useMemo(() => checkedKingSquare(fen), [fen]);
  const squares = useMemo(() => orderedSquares(orientation), [orientation]);

  const canMoveColor = useCallback(
    (color: Side) => movable !== null && color === turn && (movable === "both" || movable === color),
    [movable, turn],
  );

  const targets: LegalTarget[] = useMemo(
    () => (selected && movable ? legalTargets(fen, selected) : []),
    [selected, fen, movable],
  );
  const targetMap = useMemo(() => new Map(targets.map((t) => [t.to, t])), [targets]);

  // Clear selection whenever the position changes.
  useEffect(() => {
    setSelected(null);
    setPromotion(null);
    setDrag(null);
  }, [fen]);

  // Skip slide animation if the user just dragged the piece there.
  const skipAnim = draggedMoveRef.current;
  useEffect(() => {
    draggedMoveRef.current = false;
  }, [fen]);

  const commit = useCallback(
    (from: string, to: string, viaDrag: boolean) => {
      if (!onMove) return;
      if (isPromotionMove(fen, from, to)) {
        setPromotion({ from, to });
        return;
      }
      draggedMoveRef.current = viaDrag;
      setSelected(null);
      onMove(from, to);
    },
    [fen, onMove],
  );

  const squareFromPoint = useCallback(
    (clientX: number, clientY: number): string | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const x = Math.floor(((clientX - rect.left) / rect.width) * 8);
      const y = Math.floor(((clientY - rect.top) / rect.height) * 8);
      return xyToSquare(x, y, orientation);
    },
    [orientation],
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!movable || promotion) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const sq = squareFromPoint(e.clientX, e.clientY);
    if (!sq) return;
    const piece = pieceMap.get(sq);
    tapRef.current = { moveTo: null, wasSelected: false };

    if (selected && targetMap.has(sq)) {
      tapRef.current.moveTo = sq;
      return;
    }
    if (piece && canMoveColor(piece.color)) {
      tapRef.current.wasSelected = selected === sq;
      setSelected(sq);
      try {
        boardRef.current?.setPointerCapture(e.pointerId);
      } catch {
        /* pointer may already be released (e.g. synthetic events) */
      }
      setDrag({
        from: sq,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        active: false,
        touch: e.pointerType === "touch",
      });
      return;
    }
    setSelected(null);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const moved = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > (drag.touch ? 6 : 4);
    setDrag({ ...drag, x: e.clientX, y: e.clientY, active: drag.active || moved });
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag && e.pointerId === drag.pointerId) {
      try {
        boardRef.current?.releasePointerCapture?.(e.pointerId);
      } catch {
        /* ignore */
      }
      const d = drag;
      setDrag(null);
      if (d.active) {
        const sq = squareFromPoint(e.clientX, e.clientY);
        if (sq && sq !== d.from && legalTargets(fen, d.from).some((t) => t.to === sq)) {
          commit(d.from, sq, true);
        }
        return;
      }
      if (tapRef.current.wasSelected) setSelected(null);
      return;
    }
    const moveTo = tapRef.current.moveTo;
    if (moveTo && selected) commit(selected, moveTo, false);
    tapRef.current.moveTo = null;
  };

  const onPointerCancel = () => {
    setDrag(null);
  };

  // Keyboard move entry: arrow keys move focus, Enter/Space selects/moves.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!movable) return;
    const keys: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    if (e.key in keys && focusSq) {
      e.preventDefault();
      e.stopPropagation();
      const { x, y } = squareToXY(focusSq, orientation);
      const [dx, dy] = keys[e.key];
      const next = xyToSquare(Math.min(7, Math.max(0, x + dx)), Math.min(7, Math.max(0, y + dy)), orientation);
      if (next) setFocusSq(next);
    } else if ((e.key === "Enter" || e.key === " ") && focusSq) {
      e.preventDefault();
      e.stopPropagation();
      if (selected && targetMap.has(focusSq)) commit(selected, focusSq, false);
      else {
        const piece = pieceMap.get(focusSq);
        setSelected(piece && canMoveColor(piece.color) ? focusSq : null);
      }
    } else if (e.key === "Escape") {
      setSelected(null);
    }
  };

  const themeClass = `board-theme-${settings.boardTheme}`;
  const hlMap = useMemo(() => {
    const m = new Map<string, SquareHighlight>();
    for (const h of highlights) m.set(h.square, h);
    return m;
  }, [highlights]);

  const rect = boardRef.current?.getBoundingClientRect();
  const sqSize = rect ? rect.width / 8 : 0;
  const animate = animateLastMove && settings.animate && !skipAnim && lastMove;
  const dragPiece = drag?.active ? pieceMap.get(drag.from) : undefined;
  const dragOver = drag?.active ? squareFromPoint(drag.x, drag.y) : null;
  const dragOverTarget = dragOver && dragOver !== drag?.from && targetMap.has(dragOver) ? dragOver : null;
  let dragStyle: React.CSSProperties | null = null;
  if (dragPiece && drag && rect && sqSize) {
    const size = sqSize * (drag.touch ? TOUCH_SCALE : MOUSE_SCALE);
    const lift = drag.touch ? sqSize * TOUCH_LIFT : 0;
    // Keep the floating piece horizontally inside the board (no transient page overflow).
    const left = Math.min(Math.max(drag.x - rect.left - size / 2, -size * 0.1), rect.width - size * 0.9);
    dragStyle = { width: size, height: size, left, top: drag.y - rect.top - size / 2 - lift };
  }

  return (
    <div
      ref={boardRef}
      role="grid"
      aria-label={ariaLabel}
      tabIndex={movable ? 0 : -1}
      onFocus={() => !focusSq && setFocusSq(orientation === "w" ? "e2" : "e7")}
      onKeyDown={onKeyDown}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      className={`${themeClass} relative aspect-square w-full select-none rounded-md shadow-2xl shadow-black/40 ring-1 ring-black/40 outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${movable ? "touch-none" : ""}`}
      style={{ touchAction: movable ? "none" : "manipulation", WebkitTapHighlightColor: "transparent" }}
    >
      {/* Squares + highlights */}
      <div className="absolute inset-0 grid grid-cols-8 grid-rows-8 overflow-hidden rounded-md">
        {squares.map((sq, i) => {
          const x = i % 8;
          const y = Math.floor(i / 8);
          const dark = (x + y) % 2 === 1;
          const hl = hlMap.get(sq);
          const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
          const target = targetMap.get(sq);
          const showCoordsFile = settings.showCoordinates && y === 7;
          const showCoordsRank = settings.showCoordinates && x === 0;
          return (
            <div
              key={sq}
              data-square={sq}
              role="gridcell"
              aria-label={`${sq}${pieceMap.get(sq) ? " " + pieceName(pieceMap.get(sq)!.color, pieceMap.get(sq)!.type) : ""}`}
              className="relative"
              style={{ background: dark ? "var(--sq-dark)" : "var(--sq-light)" }}
            >
              {isLast && <div className="absolute inset-0" style={{ background: "var(--sq-last)" }} />}
              {hl && (
                <div className="absolute inset-0" style={{ background: HIGHLIGHT_BG[hl.color] }}>
                  {hl.label && (
                    <span className="absolute right-0.5 top-0.5 z-30 rounded bg-black/70 px-1 text-[clamp(7px,1.6vw,10px)] font-semibold leading-tight text-white">
                      {hl.label}
                    </span>
                  )}
                </div>
              )}
              {selected === sq && <div className="absolute inset-0" style={{ background: "var(--sq-selected)" }} />}
              {checkSq === sq && <div className="absolute inset-0 check-glow" />}
              {flashSquares.includes(sq) && <div className="absolute inset-0 animate-flash bg-red-500/60" />}
              {hintSquare === sq && <div className="absolute inset-0 animate-pulse-ring rounded-sm ring-4 ring-inset ring-sky-400" />}
              {dragOverTarget === sq && (
                <div
                  data-testid="drag-target"
                  className={`pointer-events-none absolute z-[16] ${
                    drag?.touch ? "-inset-1/2 rounded-full bg-white/25 ring-2 ring-white/50" : "inset-0 ring-4 ring-inset ring-white/50"
                  }`}
                />
              )}
              {focusSq === sq && movable && (
                <div className="kbd-focus absolute inset-0 ring-2 ring-inset ring-emerald-300/80" />
              )}
              {settings.showLegalMoves && target && (
                <div className="absolute inset-0 z-[15] flex items-center justify-center">
                  {target.capture ? (
                    <div className="h-full w-full rounded-full border-[6px] border-black/25" style={{ borderWidth: "max(4px, 9%)" }} />
                  ) : (
                    <div className="h-[30%] w-[30%] rounded-full bg-black/25" />
                  )}
                </div>
              )}
              {showCoordsFile && (
                <span
                  className="pointer-events-none absolute bottom-0 right-0.5 z-10 text-[clamp(8px,2vw,11px)] font-bold leading-none"
                  style={{ color: dark ? "var(--sq-light)" : "var(--sq-dark)" }}
                >
                  {sq[0]}
                </span>
              )}
              {showCoordsRank && (
                <span
                  className="pointer-events-none absolute left-0.5 top-0.5 z-10 text-[clamp(8px,2vw,11px)] font-bold leading-none"
                  style={{ color: dark ? "var(--sq-light)" : "var(--sq-dark)" }}
                >
                  {sq[1]}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Pieces */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {pieces.map((p) => {
          const { x, y } = squareToXY(p.square, orientation);
          const isDragged = drag?.active && drag.from === p.square;
          const animThis = animate && lastMove!.to === p.square;
          let animStyle: React.CSSProperties = {};
          if (animThis) {
            const from = squareToXY(lastMove!.from, orientation);
            animStyle = {
              ["--dx" as string]: `${(from.x - x) * 100}%`,
              ["--dy" as string]: `${(from.y - y) * 100}%`,
            };
          }
          return (
            <div
              key={animThis ? `${p.square}-${fen}` : p.square + p.color + p.type}
              className={`absolute h-[12.5%] w-[12.5%] ${animThis ? "animate-slide" : ""}`}
              style={{
                left: `${x * 12.5}%`,
                top: `${y * 12.5}%`,
                opacity: isDragged ? 0.25 : 1,
                ...animStyle,
              }}
            >
              <PieceSvg color={p.color} type={p.type} />
            </div>
          );
        })}
      </div>

      <ArrowLayer arrows={arrows} orientation={orientation} />

      {/* Dragged piece follows the pointer */}
      {dragPiece && dragStyle && (
        <div
          data-testid="drag-piece"
          data-touch={drag?.touch ? "true" : "false"}
          className="pointer-events-none absolute z-40 drop-shadow-xl"
          style={dragStyle}
        >
          <PieceSvg color={dragPiece.color} type={dragPiece.type} />
        </div>
      )}

      {/* Promotion picker */}
      {promotion && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[1px]"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
        >
          <div className="flex gap-2 rounded-xl bg-zinc-900/95 p-2 ring-1 ring-white/10" role="dialog" aria-label="Choose promotion piece">
            {PROMO_PIECES.map((t) => (
              <button
                key={t}
                type="button"
                aria-label={`Promote to ${pieceName(turn, t)}`}
                className="h-16 w-16 rounded-lg bg-zinc-800 p-1 hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-emerald-400 sm:h-20 sm:w-20"
                onClick={() => {
                  const p = promotion;
                  setPromotion(null);
                  setSelected(null);
                  onMove?.(p.from, p.to, t);
                }}
              >
                <PieceSvg color={turn} type={t} />
              </button>
            ))}
            <button
              type="button"
              className="self-center px-2 text-sm text-zinc-400 hover:text-white"
              onClick={() => setPromotion(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function pieceName(color: Side, type: PieceType): string {
  const names: Record<PieceType, string> = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
  return `${color === "w" ? "white" : "black"} ${names[type]}`;
}

export const ChessBoard = memo(ChessBoardImpl);
