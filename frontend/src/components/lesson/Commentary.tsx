import { useRef, type TouchEvent } from "react";
import type { PlaybookLesson } from "../../types";
import { childrenOf, moveLabel, type TreeIndex } from "../../lib/moveTree";
import { gameStatus } from "../../lib/chess";
import type { ExploreMove } from "../../hooks/useStudy";

const SWIPE_MIN_PX = 48;

/**
 * Fixed-height commentary card: stepping through moves never shifts the layout.
 * Touch: swipe left = next move, swipe right = previous move.
 * When the next move branches, quick chips jump straight into each line.
 */
export function Commentary({
  lesson,
  index,
  currentId,
  explore,
  fen,
  onSwipePrev,
  onSwipeNext,
  onSelectBranch,
}: {
  lesson: PlaybookLesson;
  index: TreeIndex;
  currentId: string | null;
  explore: ExploreMove[];
  fen: string;
  onSwipePrev?: () => void;
  onSwipeNext?: () => void;
  onSelectBranch?: (id: string) => void;
}) {
  const entry = currentId ? index.nodes.get(currentId) : undefined;
  const status = gameStatus(fen);
  let heading: string;
  let body: string;
  if (explore.length) {
    heading = `Exploring: ${explore[explore.length - 1].san}`;
    body = "You've left the prepared lines. Keep analysing freely, or step back to return to the lesson.";
  } else if (entry) {
    heading = moveLabel(entry, true);
    body = entry.node.comment ?? (entry.depth > 0 ? "Alternative line." : "");
  } else {
    heading = "Starting position";
    body = lesson.initialComment ?? lesson.summary;
  }

  const branches = explore.length ? [] : childrenOf(index, currentId);
  const showBranches = branches.length > 1 && onSelectBranch;

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => {
    const t = e.touches[0];
    touch.current = e.touches.length === 1 && t ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e: TouchEvent) => {
    const start = touch.current;
    touch.current = null;
    const t = e.changedTouches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) onSwipeNext?.();
    else onSwipePrev?.();
  };

  return (
    <div
      className="flex h-44 flex-col rounded-xl bg-zinc-900/70 p-3 ring-1 ring-zinc-800 sm:h-48"
      style={{ touchAction: "pan-y" }}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      onTouchCancel={() => (touch.current = null)}
      data-testid="commentary"
    >
      <div className="mb-1 flex items-center gap-2" aria-live="polite">
        <span className="font-mono text-sm font-semibold text-emerald-300">{heading}</span>
        {entry && entry.depth > 0 && !explore.length && (
          <span className="rounded bg-zinc-800 px-1.5 text-[11px] text-zinc-400">variation</span>
        )}
        {status === "checkmate" && <span className="rounded bg-rose-600/20 px-1.5 text-[11px] font-semibold text-rose-300">Checkmate</span>}
        {status === "stalemate" && <span className="rounded bg-amber-600/20 px-1.5 text-[11px] font-semibold text-amber-300">Stalemate</span>}
        {status === "check" && <span className="rounded bg-orange-600/20 px-1.5 text-[11px] font-semibold text-orange-300">Check</span>}
        <span className="ml-auto text-[11px] text-zinc-600 [@media(hover:hover)]:hidden" aria-hidden="true">
          ‹ swipe ›
        </span>
      </div>
      <p className="scroll-thin min-h-0 flex-1 overflow-y-auto text-[15px] leading-relaxed text-zinc-300">
        {body || <span className="text-zinc-500">Continue with → to follow the line.</span>}
      </p>
      {/* Always reserve the chip row so branching positions don't shift the layout. */}
      <div className="mt-2 flex h-9 shrink-0 items-center gap-1.5 overflow-x-auto scroll-thin" role={showBranches ? "group" : undefined} aria-label={showBranches ? "Choose a line" : undefined}>
        {showBranches ? (
          <>
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-zinc-500">Lines</span>
            {branches.map((id, i) => {
              const e = index.nodes.get(id)!;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectBranch(id)}
                  className={`flex min-h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 font-mono text-sm transition-colors ${
                    i === 0
                      ? "bg-emerald-600/20 text-emerald-200 ring-1 ring-emerald-500/40 hover:bg-emerald-600/30"
                      : "bg-zinc-800 text-zinc-200 hover:bg-zinc-700"
                  }`}
                  aria-label={`${i === 0 ? "Main line" : "Variation"}: ${moveLabel(e, true)}`}
                >
                  {moveLabel(e, true)}
                  {i === 0 && <span className="font-sans text-[10px] uppercase text-emerald-400/80">main</span>}
                </button>
              );
            })}
          </>
        ) : (
          <span className="text-xs text-zinc-600">
            {explore.length ? "Off-book analysis" : nextHint(index, currentId)}
          </span>
        )}
      </div>
    </div>
  );
}

function nextHint(index: TreeIndex, currentId: string | null): string {
  const kids = childrenOf(index, currentId);
  if (!kids.length) return "End of line";
  return `Next: ${moveLabel(index.nodes.get(kids[0])!, true)}`;
}
