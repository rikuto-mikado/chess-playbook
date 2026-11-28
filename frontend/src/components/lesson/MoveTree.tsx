import { useEffect, useRef, type ReactNode } from "react";
import { moveLabel, ROOT, type IndexedNode, type TreeIndex } from "../../lib/moveTree";
import type { ExploreMove } from "../../hooks/useStudy";

const ANNOT_COLOR: Record<string, string> = {
  "!": "text-emerald-400",
  "!!": "text-teal-300",
  "?": "text-orange-400",
  "??": "text-red-400",
  "!?": "text-sky-300",
  "?!": "text-amber-300",
};

function MoveChip({
  label,
  active,
  depth,
  annotation,
  hasComment,
  onClick,
  chipRef,
}: {
  label: string;
  active: boolean;
  depth: number;
  annotation?: string;
  hasComment: boolean;
  onClick: () => void;
  chipRef?: (el: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={chipRef}
      type="button"
      onClick={onClick}
      aria-current={active ? "step" : undefined}
      className={`inline-flex min-h-8 items-center rounded-md px-2 py-1 font-mono text-[13px] leading-none transition-colors ${
        active
          ? "bg-emerald-600 text-white shadow"
          : depth === 0
            ? "text-zinc-100 hover:bg-zinc-800"
            : "text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
      }`}
    >
      <span className={annotation && !active ? ANNOT_COLOR[annotation] : ""}>{label}</span>
      {hasComment && <span className={`ml-1 h-1 w-1 rounded-full ${active ? "bg-white/80" : "bg-sky-400/80"}`} aria-hidden />}
    </button>
  );
}

export function MoveTree({
  index,
  currentId,
  onSelect,
  explore,
  onClearExplore,
}: {
  index: TreeIndex;
  currentId: string | null;
  onSelect: (id: string | null) => void;
  explore: ExploreMove[];
  onClearExplore: () => void;
}) {
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = activeRef.current;
    const box = containerRef.current;
    if (!el || !box) return;
    const er = el.getBoundingClientRect();
    const br = box.getBoundingClientRect();
    if (er.top < br.top || er.bottom > br.bottom) {
      box.scrollTop += er.top - br.top - br.height / 2 + er.height / 2;
    }
  }, [currentId]);

  const renderSequence = (firstId: string, depth: number): ReactNode[] => {
    const out: ReactNode[] = [];
    let cur: string | undefined = firstId;
    let needNumber = true;
    while (cur) {
      const entry: IndexedNode = index.nodes.get(cur)!;
      const id = cur;
      const active = id === currentId && explore.length === 0;
      out.push(
        <MoveChip
          key={id}
          label={moveLabel(entry, needNumber)}
          active={active}
          depth={depth}
          annotation={entry.node.annotation}
          hasComment={Boolean(entry.node.comment)}
          onClick={() => onSelect(id)}
          chipRef={active ? (el) => (activeRef.current = el) : undefined}
        />,
      );
      needNumber = false;
      const siblings = entry.parent === ROOT ? index.rootChildren : index.nodes.get(entry.parent)!.children;
      if (siblings[0] === id && siblings.length > 1) {
        out.push(
          <div key={`${id}-vars`} className="my-1 w-full space-y-1 border-l-2 border-zinc-700/80 pl-2">
            {siblings.slice(1).map((alt) => (
              <div key={alt} className="flex flex-wrap items-center gap-0.5 rounded-md bg-zinc-900/70 py-0.5">
                {renderSequence(alt, depth + 1)}
              </div>
            ))}
          </div>,
        );
        needNumber = true;
      }
      cur = entry.children[0];
    }
    return out;
  };

  return (
    <div ref={containerRef} className="scroll-thin max-h-[22rem] overflow-y-auto lg:max-h-[min(42vh,30rem)]">
      <div className="flex flex-wrap items-center gap-0.5">
        <MoveChip label="Start" active={currentId === null && explore.length === 0} depth={0} hasComment={false} onClick={() => onSelect(null)} />
        {index.rootChildren[0] && renderSequence(index.rootChildren[0], 0)}
      </div>
      {index.rootChildren.length > 1 && (
        <div className="mt-1 space-y-1 border-l-2 border-zinc-700/80 pl-2">
          {index.rootChildren.slice(1).map((alt) => (
            <div key={alt} className="flex flex-wrap items-center gap-0.5">
              {renderSequence(alt, 1)}
            </div>
          ))}
        </div>
      )}
      {explore.length > 0 && (
        <div className="mt-3 rounded-lg bg-violet-500/10 p-2 ring-1 ring-violet-500/30">
          <div className="mb-1 flex items-center justify-between text-xs font-semibold text-violet-300">
            Your analysis (off-book)
            <button type="button" onClick={onClearExplore} className="min-h-8 rounded px-2 text-violet-200 hover:bg-violet-500/20">
              Back to lesson
            </button>
          </div>
          <div className="flex flex-wrap gap-1 font-mono text-[13px] text-violet-100">
            {explore.map((m, i) => (
              <span key={i} className={`rounded px-1.5 py-1 ${i === explore.length - 1 ? "bg-violet-600 text-white" : ""}`}>
                {m.san}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
