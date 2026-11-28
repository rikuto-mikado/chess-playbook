import { repository } from "../lib/repository";
import { CATEGORY_META } from "../data/taxonomy";
import type { CategoryType, PlaybookLesson } from "../types";
import { href } from "../hooks/useHashRoute";
import { useProgress } from "../hooks/useProgress";
import { LessonCard } from "../components/ui/LessonCard";
import { MiniBoard } from "../components/board/MiniBoard";
import { Icon, type IconName } from "../components/ui/Icon";
import { fenAfter } from "../lib/builder";

const HERO_FEN = fenAfter("e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+ Ke6");

const PILLARS: { id: CategoryType; icon: IconName; fen: string; ring: string; text: string }[] = [
  { id: "opening", icon: "book", fen: "r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3", ring: "hover:ring-emerald-500/50", text: "text-emerald-300" },
  { id: "tactics", icon: "bolt", fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", ring: "hover:ring-amber-500/50", text: "text-amber-300" },
  { id: "endgame", icon: "crown", fen: "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1", ring: "hover:ring-sky-500/50", text: "text-sky-300" },
];

export function HomePage() {
  const { progress } = useProgress();
  const all = repository.listLessons();
  const totalDrills = all.reduce((n, l) => n + l.drills.length, 0);
  const solved = Object.keys(progress.drills).length;
  const recent = progress.lastVisited
    .map((id) => repository.getLesson(id))
    .filter((l): l is PlaybookLesson => Boolean(l))
    .slice(0, 3);
  const nextUp = all.filter((l) => l.difficulty === "beginner" && !l.drills.every((d) => progress.drills[d.id])).slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-10">
      <section className="grid items-center gap-6 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
            Learn <span className="text-emerald-400">why</span> the moves work.
          </h1>
          <p className="mt-3 max-w-xl text-zinc-400 sm:text-lg">
            Annotated opening trees, tactical motifs and essential endgames — every line verified move-by-move, with
            arrows, key squares and interactive drills that work as well on your phone as on your desk.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={href.category("opening")} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-500">
              Start studying <Icon name="next" className="h-4 w-4" />
            </a>
            <a href={href.category("tactics")} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-zinc-800 px-4 font-semibold text-zinc-100 hover:bg-zinc-700">
              Train tactics
            </a>
          </div>
          <dl className="mt-6 flex gap-6 text-sm">
            <div>
              <dt className="text-zinc-500">Lessons</dt>
              <dd className="font-mono text-xl text-zinc-100">{all.length}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Drills</dt>
              <dd className="font-mono text-xl text-zinc-100">{totalDrills}</dd>
            </div>
            <div>
              <dt className="text-zinc-500">Solved</dt>
              <dd className="font-mono text-xl text-emerald-400">{solved}</dd>
            </div>
          </dl>
        </div>
        <div className="mx-auto hidden w-full max-w-sm lg:block">
          <MiniBoard fen={HERO_FEN} className="shadow-2xl shadow-emerald-900/20 ring-1 ring-zinc-800" />
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {PILLARS.map((p) => {
          const meta = CATEGORY_META[p.id];
          const lessons = repository.listLessons({ category: p.id });
          const drills = lessons.flatMap((l) => l.drills);
          const done = drills.filter((d) => progress.drills[d.id]).length;
          return (
            <a key={p.id} href={href.category(p.id)} className={`group flex gap-4 rounded-2xl bg-zinc-900/70 p-4 ring-1 ring-zinc-800 transition ${p.ring}`}>
              <div className="w-24 shrink-0">
                <MiniBoard fen={p.fen} />
              </div>
              <div className="min-w-0">
                <div className={`flex items-center gap-2 font-semibold ${p.text}`}>
                  <Icon name={p.icon} className="h-4 w-4" />
                  {meta.title}
                </div>
                <p className="mt-1 line-clamp-3 text-sm text-zinc-400">{meta.blurb}</p>
                <p className="mt-2 text-xs text-zinc-500">
                  {lessons.length} lessons · {done}/{drills.length} drills
                </p>
              </div>
            </a>
          );
        })}
      </section>

      {recent.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold text-zinc-100">Continue where you left off</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {recent.map((l) => <LessonCard key={l.id} lesson={l} />)}
          </div>
        </section>
      )}

      {nextUp.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-semibold text-zinc-100">Suggested for you</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {nextUp.map((l) => <LessonCard key={l.id} lesson={l} />)}
          </div>
        </section>
      )}
    </div>
  );
}
