import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PlaybookLesson, Side } from "../types";
import { repository } from "../lib/repository";
import { useStudy } from "../hooks/useStudy";
import { useDrillRunner } from "../hooks/useDrillRunner";
import { useProgress } from "../hooks/useProgress";
import { useSettings } from "../hooks/useSettings";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { href, navigate } from "../hooks/useHashRoute";
import { ChessBoard } from "../components/board/ChessBoard";
import { MaterialBar } from "../components/board/MaterialBar";
import { BoardControls } from "../components/lesson/BoardControls";
import { Commentary } from "../components/lesson/Commentary";
import { MoveTree } from "../components/lesson/MoveTree";
import { LessonInfo } from "../components/lesson/LessonInfo";
import { DrillFeedback, DrillPanel } from "../components/drill/DrillPanel";
import { Tabs } from "../components/ui/Tabs";
import { Badge, DifficultyBadge } from "../components/ui/Badge";
import { Icon } from "../components/ui/Icon";
import { CATEGORY_META, subCategoryTitle } from "../data/taxonomy";
import { playSound, soundForSan } from "../lib/sound";
import { NotFound } from "./NotFound";

export function LessonPage({ id, mode }: { id: string; mode: "study" | "drill" }) {
  const lesson = repository.getLesson(id);
  const { visit } = useProgress();
  useEffect(() => {
    if (lesson) visit(lesson.id);
  }, [lesson, visit]);
  useEffect(() => {
    if (lesson) document.title = `${lesson.title} · CheckmateBox`;
    return () => {
      document.title = "CheckmateBox";
    };
  }, [lesson]);
  if (!lesson) return <NotFound />;
  return <LessonStudio key={lesson.id} lesson={lesson} mode={mode} />;
}

type StudyTab = "moves" | "ideas" | "drills";

/** Study auto-play cadence. */
const AUTOPLAY_MS = 1100;

function LessonStudio({ lesson, mode }: { lesson: PlaybookLesson; mode: "study" | "drill" }) {
  const { progress, recordDrill, markStudied, toggleBookmark } = useProgress();
  const { settings } = useSettings();
  const [drillIndex, setDrillIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tab, setTab] = useState<StudyTab>("moves");

  const onReachEnd = useCallback(() => markStudied(lesson.id), [markStudied, lesson.id]);
  const study = useStudy(lesson, onReachEnd);
  const drill = lesson.drills[Math.min(drillIndex, lesson.drills.length - 1)];
  const runner = useDrillRunner(drill, recordDrill);

  const [playing, setPlaying] = useState(false);

  useEffect(() => setFlipped(false), [mode, drillIndex]);
  useEffect(() => setPlaying(false), [mode]);

  const baseSide: Side = mode === "drill" ? drill.playerSide : lesson.perspective;
  const orientation: Side = flipped ? (baseSide === "w" ? "b" : "w") : baseSide;
  const isDrill = mode === "drill";

  const setMode = (m: "study" | "drill") => navigate(href.lesson(lesson.id, m), true);

  // ---- Study: auto-play -------------------------------------------------
  /** Any manual navigation pauses auto-play. */
  const manual = useCallback(
    <A extends unknown[]>(fn: (...args: A) => void) =>
      (...args: A) => {
        setPlaying(false);
        fn(...args);
      },
    [],
  );
  const { atEnd, explore, goNext, goStart, clearExplore } = study;
  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (explore.length) clearExplore();
    else if (atEnd) goStart();
    else goNext();
    setPlaying(true);
  }, [playing, explore.length, clearExplore, atEnd, goStart, goNext]);

  useEffect(() => {
    if (!playing || isDrill) return;
    if (atEnd) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(goNext, AUTOPLAY_MS);
    return () => window.clearTimeout(t);
  }, [playing, isDrill, atEnd, goNext, study.currentId]);

  // ---- Study: move sounds (board moves, stepping, auto-play) -------------
  const posKey = `${study.currentId ?? "root"}|${study.explore.length}`;
  const lastSan = study.explore.length
    ? study.explore[study.explore.length - 1].san
    : study.currentId
      ? study.index.nodes.get(study.currentId)?.node.san
      : undefined;
  const prevPosKey = useRef(posKey);
  useEffect(() => {
    if (prevPosKey.current === posKey) return;
    prevPosKey.current = posKey;
    if (!isDrill && settings.sound && study.forward && lastSan) playSound(soundForSan(lastSan));
  }, [posKey, isDrill, settings.sound, study.forward, lastSan]);

  const onStudyMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      setPlaying(false);
      study.playMove(from, to, promotion);
    },
    [study],
  );

  // ---- Drill: solution replay navigation ---------------------------------
  const complete = runner.state.status === "complete";
  const replayTotal = runner.state.history.length;
  const replayPly = runner.viewPly ?? replayTotal;

  const flip = () => setFlipped((f) => !f);

  useKeyboardShortcuts(
    isDrill
      ? complete
        ? {
            ArrowLeft: () => runner.setViewPly(replayPly - 1),
            ArrowRight: () => runner.setViewPly(replayPly + 1),
            ArrowUp: () => runner.setViewPly(0),
            ArrowDown: () => runner.setViewPly(null),
            f: flip,
          }
        : { f: flip, h: runner.hint }
      : {
          ArrowLeft: manual(study.goPrev),
          ArrowRight: manual(study.goNext),
          ArrowUp: manual(study.goStart),
          ArrowDown: manual(study.goEnd),
          f: flip,
          h: study.toggleHint,
          " ": togglePlay,
        },
  );

  const nextDrill = drillIndex < lesson.drills.length - 1 ? () => setDrillIndex(drillIndex + 1) : undefined;

  const solvedCount = lesson.drills.filter((d) => progress.drills[d.id]).length;
  const bookmarked = progress.bookmarks.includes(lesson.id);
  const accent = CATEGORY_META[lesson.category];

  const boardProps = useMemo(
    () =>
      isDrill
        ? {
            fen: runner.boardFen,
            arrows: runner.showHintArrows && !complete ? drill.arrowsOnHint ?? [] : [],
            highlights: [],
            lastMove: runner.boardLastMove,
            movable: runner.state.status === "playing" ? drill.playerSide : null,
            onMove: runner.onMove,
            flashSquares: runner.flash,
            hintSquare: runner.hintSquare,
            animateLastMove: true,
          }
        : {
            fen: study.fen,
            arrows: study.arrows,
            highlights: study.highlights,
            lastMove: study.lastMove,
            movable: "both" as const,
            onMove: onStudyMove,
            flashSquares: [],
            hintSquare: null,
            animateLastMove: study.forward,
          },
    [isDrill, runner, drill, study, onStudyMove, complete],
  );

  return (
    <div className="mx-auto w-full max-w-7xl px-0 pb-8 sm:px-4 lg:px-6 lg:pt-4">
      {/* Header */}
      <header className="flex items-center gap-2 px-3 py-2 sm:px-0 lg:mb-3">
        <a
          href={href.category(lesson.category)}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white"
          aria-label={`Back to ${accent.title}`}
        >
          <Icon name="back" />
        </a>
        <div className="min-w-0 flex-1">
          <div className="hidden items-center gap-1.5 text-xs text-zinc-500 sm:flex">
            <span>{accent.title}</span>
            <span>/</span>
            <span>{subCategoryTitle(lesson.subCategory)}</span>
          </div>
          <h1 className="truncate text-base font-bold text-white sm:text-xl">{lesson.title}</h1>
        </div>
        <div className="flex shrink-0 rounded-lg bg-zinc-900 p-1 ring-1 ring-zinc-800" role="tablist" aria-label="Mode">
          {(["study", "drill"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-9 rounded-md px-3 text-sm font-semibold capitalize transition-colors ${
                mode === m ? (m === "drill" ? "bg-amber-500 text-zinc-950" : "bg-emerald-600 text-white") : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => toggleBookmark(lesson.id)}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? "Remove bookmark" : "Bookmark lesson"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-zinc-800 ${bookmarked ? "text-amber-400" : "text-zinc-500"}`}
        >
          <Icon name="bookmark" filled={bookmarked} />
        </button>
      </header>

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(360px,460px)] lg:items-start lg:gap-6">
        {/* Board column */}
        {/* Below lg (portrait), the board + controls dock at the top while the panel scrolls beneath. */}
        <div
          data-testid="board-dock"
          className="sticky top-0 z-20 bg-zinc-950 pb-2 shadow-[0_10px_14px_-10px_rgba(0,0,0,0.9)] max-lg:landscape:static lg:top-20 lg:bg-transparent lg:pb-0 lg:shadow-none"
        >
          <div className="mx-auto w-full max-w-[min(100vw,520px)] max-lg:portrait:max-w-[min(100vw,520px,max(260px,calc(100dvh-18rem)))] lg:max-w-[min(100%,calc(100dvh-18rem))]">
            <MaterialBar fen={boardProps.fen} side={orientation === "w" ? "b" : "w"} />
            <ChessBoard {...boardProps} orientation={orientation} ariaLabel={`${lesson.title} board`} />
            <MaterialBar fen={boardProps.fen} side={orientation} />
            <div className="mt-1 px-2 sm:px-0">
              {isDrill ? (
                complete ? (
                  <BoardControls
                    onFirst={() => runner.setViewPly(0)}
                    onPrev={() => runner.setViewPly(replayPly - 1)}
                    onNext={() => runner.setViewPly(replayPly + 1)}
                    onLast={() => runner.setViewPly(null)}
                    onFlip={flip}
                    canBack={replayPly > 0}
                    canForward={replayPly < replayTotal}
                    hintDisabled
                  />
                ) : (
                  <BoardControls
                    firstLabel="Restart drill"
                    onFlip={flip}
                    onHint={runner.hint}
                    onFirst={runner.restart}
                    canBack={runner.state.history.length > 0}
                    canForward={false}
                    hintActive={runner.state.hintLevel > 0}
                    hintDisabled={runner.state.status !== "playing"}
                  />
                )
              ) : (
                <BoardControls
                  onFirst={manual(study.goStart)}
                  onPrev={manual(study.goPrev)}
                  onNext={manual(study.goNext)}
                  onLast={manual(study.goEnd)}
                  onFlip={flip}
                  onHint={study.toggleHint}
                  onPlayToggle={togglePlay}
                  playing={playing}
                  playDisabled={study.atEnd && study.atStart}
                  canBack={!study.atStart}
                  canForward={!study.atEnd}
                  hintActive={study.showHint}
                  hintDisabled={study.hintArrows.length === 0}
                />
              )}
            </div>
          </div>
        </div>

        {/* Panel column */}
        <div className="mt-3 space-y-3 px-3 sm:px-0 lg:mt-0">
          <div className={`flex-wrap items-center gap-1.5 ${isDrill ? "hidden lg:flex" : "flex"}`}>
            <DifficultyBadge difficulty={lesson.difficulty} />
            {lesson.ecoCode && <Badge tone="violet">ECO {lesson.ecoCode}</Badge>}
            <Badge>{subCategoryTitle(lesson.subCategory)}</Badge>
            <Badge tone={solvedCount === lesson.drills.length ? "emerald" : "neutral"}>
              Drills {solvedCount}/{lesson.drills.length}
            </Badge>
            {progress.studied[lesson.id] && <Badge tone="emerald">Studied</Badge>}
          </div>

          {isDrill ? (
            <>
              <DrillFeedback runner={runner} onNext={nextDrill} onStudy={() => setMode("study")} />
              <DrillPanel
                lesson={lesson}
                activeIndex={drillIndex}
                onSelect={setDrillIndex}
                runner={runner}
                progress={progress}
              />
              <details className="rounded-xl bg-zinc-900/60 ring-1 ring-zinc-800">
                <summary className="flex min-h-11 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-300">
                  Lesson notes
                </summary>
                <div className="px-4 pb-4">
                  <LessonInfo lesson={lesson} />
                </div>
              </details>
            </>
          ) : (
            <>
              <Commentary
                lesson={lesson}
                index={study.index}
                currentId={study.currentId}
                explore={study.explore}
                fen={study.fen}
                onSwipePrev={manual(study.goPrev)}
                onSwipeNext={manual(study.goNext)}
                onSelectBranch={manual(study.goTo)}
              />
              <Tabs<StudyTab>
                tabs={[
                  { id: "moves", label: "Moves" },
                  { id: "ideas", label: "Key Ideas" },
                  { id: "drills", label: "Drills", count: lesson.drills.length },
                ]}
                active={tab}
                onChange={setTab}
              />
              <div className="min-h-48">
                {tab === "moves" && (
                  <div className="rounded-xl bg-zinc-900/40 p-2 ring-1 ring-zinc-800">
                    <MoveTree
                      index={study.index}
                      currentId={study.currentId}
                      onSelect={manual(study.goTo)}
                      explore={study.explore}
                      onClearExplore={manual(study.clearExplore)}
                    />
                    <p className="mt-2 hidden text-xs text-zinc-500 lg:block">
                      Shortcuts: ← → step · ↑ ↓ start/end · space auto-play · f flip · h hint. Play moves on the board to follow or explore.
                    </p>
                  </div>
                )}
                {tab === "ideas" && <LessonInfo lesson={lesson} />}
                {tab === "drills" && (
                  <ol className="space-y-1.5">
                    {lesson.drills.map((d, i) => {
                      const r = progress.drills[d.id];
                      return (
                        <li key={d.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setDrillIndex(i);
                              setMode("drill");
                            }}
                            className="flex min-h-13 w-full items-center gap-3 rounded-lg bg-zinc-900/60 px-3 text-left hover:bg-zinc-800"
                          >
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${r ? "bg-emerald-500 text-zinc-950" : "bg-zinc-700 text-zinc-300"}`}>
                              {r ? <Icon name="check" className="h-3.5 w-3.5" /> : i + 1}
                            </span>
                            <span className="flex-1">
                              <span className="block text-sm font-medium text-zinc-100">{d.title}</span>
                              <span className="block text-xs text-zinc-500">{d.prompt}</span>
                            </span>
                            <Icon name="play" className="h-4 w-4 text-amber-400" />
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
