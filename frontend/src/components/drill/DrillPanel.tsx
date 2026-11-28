import type { PlaybookLesson } from "../../types";
import type { DrillRunner } from "../../hooks/useDrillRunner";
import type { ProgressState } from "../../hooks/useProgress";
import { Icon } from "../ui/Icon";
import { fullMoveNumber, sideToMove } from "../../lib/chess";

const FEEDBACK_STYLE = {
  info: "bg-zinc-900/70 text-zinc-200 ring-zinc-800",
  correct: "bg-emerald-500/10 text-emerald-200 ring-emerald-500/40",
  wrong: "bg-rose-500/10 text-rose-200 ring-rose-500/40",
  done: "bg-emerald-500/15 text-emerald-100 ring-emerald-400/50",
} as const;

const ACTION_BASE =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition-colors disabled:opacity-40";

/**
 * Fixed-height drill status card. Its action row is always present (zero layout shift),
 * sits right under the status line so it stays within thumb reach just below the docked
 * board, and holds the follow-up: Hint/Solution while playing, Retry/Next when done.
 */
export function DrillFeedback({
  runner,
  onNext,
  onStudy,
}: {
  runner: DrillRunner;
  /** Advance to the next drill; omitted on the last drill. */
  onNext?: () => void;
  /** Return to study mode (offered after the last drill). */
  onStudy?: () => void;
}) {
  const { state, drill } = runner;
  const fb = state.feedback ?? { kind: "info" as const, text: drill.prompt };
  const total = drill.solutionLine.length;
  const complete = state.status === "complete";
  const done = complete ? total : state.stepIndex;
  const failed = runner.revealed || fb.kind === "wrong";
  return (
    <div className={`flex h-48 flex-col rounded-xl p-3 ring-1 transition-colors sm:h-52 ${FEEDBACK_STYLE[fb.kind]}`} aria-live="polite">
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          {fb.kind === "done" && <Icon name="check" className="h-4 w-4 text-emerald-300" />}
          {fb.kind === "wrong" && <Icon name="x" className="h-4 w-4 text-rose-300" />}
          {state.status === "complete" ? (runner.revealed ? "Solution" : "Solved!") : drill.playerSide === "w" ? "White to move" : "Black to move"}
        </span>
        <span className="flex gap-1" aria-label={`Step ${Math.min(done + 1, total)} of ${total}`}>
          {drill.solutionLine.map((_, i) => (
            <span key={i} className={`h-1.5 w-5 rounded-full ${i < done ? "bg-emerald-400" : i === done && state.status !== "complete" ? "bg-zinc-400" : "bg-zinc-700"}`} />
          ))}
        </span>
      </div>
      <div className="mb-2 flex h-11 shrink-0 gap-2">
        {complete ? (
          <>
            <button type="button" onClick={runner.restart} className={`${ACTION_BASE} flex-1 bg-zinc-800 text-zinc-100 hover:bg-zinc-700`}>
              <Icon name="reset" className="h-4 w-4" /> Retry
            </button>
            {onNext ? (
              <button type="button" onClick={onNext} className={`${ACTION_BASE} flex-[2] bg-emerald-600 text-white hover:bg-emerald-500`}>
                Next drill <Icon name="next" className="h-4 w-4" />
              </button>
            ) : onStudy ? (
              <button type="button" onClick={onStudy} className={`${ACTION_BASE} flex-[2] bg-emerald-600 text-white hover:bg-emerald-500`}>
                <Icon name="book" className="h-4 w-4" /> Back to study
              </button>
            ) : null}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={runner.hint}
              disabled={state.status !== "playing"}
              className={`${ACTION_BASE} flex-1 bg-zinc-800 text-zinc-100 hover:bg-zinc-700`}
            >
              <Icon name="hint" className="h-4 w-4" /> Hint
            </button>
            <button type="button" onClick={runner.revealSolution} className={`${ACTION_BASE} flex-1 bg-zinc-800 text-zinc-100 hover:bg-zinc-700`}>
              <Icon name="eye" className="h-4 w-4" /> Solution
            </button>
            {failed && (
              <button type="button" onClick={runner.restart} className={`${ACTION_BASE} flex-1 bg-rose-600/80 text-white hover:bg-rose-500`}>
                <Icon name="reset" className="h-4 w-4" /> Retry
              </button>
            )}
          </>
        )}
      </div>
      <p className="scroll-thin min-h-0 flex-1 overflow-y-auto text-[15px] leading-relaxed">
        {fb.text}
        {state.status === "opponent" && <span className="block text-xs text-zinc-400">Opponent is replying…</span>}
      </p>
    </div>
  );
}

/** Clickable solution moves after a drill is solved/revealed: inspect any intermediate position. */
function SolutionReplay({ runner }: { runner: DrillRunner }) {
  const { state, drill, viewPly, setViewPly } = runner;
  const total = state.history.length;
  const current = viewPly ?? total;
  const chip = (active: boolean) =>
    `min-h-9 rounded-md px-2 font-mono text-sm transition-colors ${
      active ? "bg-emerald-600 text-white" : "bg-zinc-800/80 text-zinc-200 hover:bg-zinc-700"
    }`;
  return (
    <div className="mt-3" aria-label="Solution replay">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Solution · tap a move to inspect</span>
        <span className="flex gap-1">
          <button type="button" aria-label="Previous solution move" disabled={current === 0} onClick={() => setViewPly(current - 1)} className="flex h-9 w-9 items-center justify-center rounded-md bg-zinc-800 text-zinc-200 hover:bg-zinc-700 disabled:opacity-40">
            <Icon name="prev" className="h-4 w-4" />
          </button>
          <button type="button" aria-label="Next solution move" disabled={current === total} onClick={() => setViewPly(current + 1)} className="flex h-9 w-9 items-center justify-center rounded-md bg-zinc-800 text-zinc-200 hover:bg-zinc-700 disabled:opacity-40">
            <Icon name="next" className="h-4 w-4" />
          </button>
        </span>
      </div>
      <ol className="flex flex-wrap gap-1">
        <li>
          <button type="button" className={chip(current === 0)} aria-current={current === 0 ? "step" : undefined} onClick={() => setViewPly(0)}>
            Start
          </button>
        </li>
        {state.history.map((h, i) => {
          const before = i === 0 ? drill.initialFen : state.history[i - 1].fenAfter;
          const white = sideToMove(before) === "w";
          const n = fullMoveNumber(before);
          const label = white ? `${n}. ${h.san}` : i === 0 ? `${n}… ${h.san}` : h.san;
          const ply = i + 1;
          return (
            <li key={i}>
              <button
                type="button"
                className={`${chip(current === ply)} ${h.by === "opponent" && current !== ply ? "text-zinc-400" : ""}`}
                aria-current={current === ply ? "step" : undefined}
                aria-label={`${white ? `${n}.` : `${n}...`} ${h.san} (${h.by === "player" ? "your move" : "reply"})`}
                onClick={() => setViewPly(ply)}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function DrillPanel({
  lesson,
  activeIndex,
  onSelect,
  runner,
  progress,
}: {
  lesson: PlaybookLesson;
  activeIndex: number;
  onSelect: (i: number) => void;
  runner: DrillRunner;
  progress: ProgressState;
}) {
  const { state, drill } = runner;
  const complete = state.status === "complete";
  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-zinc-900/60 p-3 ring-1 ring-zinc-800">
        <h3 className="text-sm font-semibold text-zinc-100">{drill.title}</h3>
        <p className="mt-1 text-sm text-zinc-400">{drill.prompt}</p>
        {complete && <SolutionReplay runner={runner} />}
        {state.mistakes + state.hintsUsed > 0 && (
          <p className="mt-2 text-xs text-zinc-500">
            {state.mistakes} mistake{state.mistakes === 1 ? "" : "s"} · {state.hintsUsed} hint{state.hintsUsed === 1 ? "" : "s"}
          </p>
        )}
      </div>

      <ol className="space-y-1.5">
        {lesson.drills.map((d, i) => {
          const result = progress.drills[d.id];
          return (
            <li key={d.id}>
              <button
                type="button"
                onClick={() => onSelect(i)}
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-sm transition-colors ${
                  i === activeIndex ? "bg-zinc-800 ring-1 ring-emerald-500/50" : "bg-zinc-900/60 hover:bg-zinc-800/80"
                }`}
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${result ? (result.clean ? "bg-emerald-500 text-zinc-950" : "bg-emerald-800 text-emerald-100") : "bg-zinc-700 text-zinc-300"}`}>
                  {result ? <Icon name="check" className="h-3.5 w-3.5" /> : i + 1}
                </span>
                <span className="flex-1 text-zinc-200">{d.title}</span>
                <span className="text-xs text-zinc-500">{d.playerSide === "w" ? "White" : "Black"}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
