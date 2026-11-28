import { useMemo, useState } from "react";
import type { CategoryType, Difficulty } from "../types";
import { repository, matchesQuery } from "../lib/repository";
import { CATEGORY_META, subCategoriesOf } from "../data/taxonomy";
import { LessonCard } from "../components/ui/LessonCard";
import { Icon } from "../components/ui/Icon";
import { useProgress } from "../hooks/useProgress";

const DIFFICULTIES: Difficulty[] = ["beginner", "intermediate", "advanced", "master"];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`min-h-9 shrink-0 rounded-full px-3 text-sm font-medium transition-colors ${
        active ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-300 ring-1 ring-zinc-800 hover:bg-zinc-800"
      }`}
    >
      {children}
    </button>
  );
}

export function CategoryPage({ category }: { category: CategoryType }) {
  const meta = CATEGORY_META[category];
  const subs = subCategoriesOf(category);
  const [sub, setSub] = useState<string | null>(null);
  const [diff, setDiff] = useState<Difficulty | null>(null);
  const [query, setQuery] = useState("");
  const { progress } = useProgress();

  const all = useMemo(() => repository.listLessons({ category }), [category]);
  const filtered = all.filter(
    (l) => (!sub || l.subCategory === sub) && (!diff || l.difficulty === diff) && matchesQuery(l, query),
  );
  const totalDrills = all.reduce((n, l) => n + l.drills.length, 0);
  const solved = all.reduce((n, l) => n + l.drills.filter((d) => progress.drills[d.id]).length, 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white sm:text-3xl">{meta.title}</h1>
          <p className="mt-1 max-w-2xl text-zinc-400">{meta.blurb}</p>
        </div>
        <div className="text-right text-sm text-zinc-400">
          <div className="font-mono text-lg text-zinc-100">
            {solved}/{totalDrills}
          </div>
          drills solved
          <div className="mt-1 h-1.5 w-40 overflow-hidden rounded-full bg-zinc-800">
            <div className="h-full bg-emerald-500" style={{ width: `${totalDrills ? (solved / totalDrills) * 100 : 0}%` }} />
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={category === "opening" ? "Filter by name, ECO (e.g. C50), idea…" : "Filter by name, motif, tag…"}
            aria-label={`Filter ${meta.title}`}
            className="h-11 w-full rounded-lg bg-zinc-900 pl-9 pr-3 text-[16px] text-zinc-100 ring-1 ring-zinc-800 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm"
          />
        </div>
        <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
          <Chip active={sub === null} onClick={() => setSub(null)}>All</Chip>
          {subs.map((s) => (
            <Chip key={s.id} active={sub === s.id} onClick={() => setSub(sub === s.id ? null : s.id)}>
              {s.title}
            </Chip>
          ))}
        </div>
        <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
          {DIFFICULTIES.map((d) => (
            <Chip key={d} active={diff === d} onClick={() => setDiff(diff === d ? null : d)}>
              {d[0].toUpperCase() + d.slice(1)}
            </Chip>
          ))}
        </div>
      </div>

      {(sub ? subs.filter((s) => s.id === sub) : subs).map((s) => {
        const lessons = filtered.filter((l) => l.subCategory === s.id);
        if (lessons.length === 0) return null;
        return (
          <section key={s.id} className="mt-8">
            <h2 className="text-lg font-semibold text-zinc-100">{s.title}</h2>
            <p className="mb-3 text-sm text-zinc-500">{s.description}</p>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {lessons.map((l) => (
                <LessonCard key={l.id} lesson={l} />
              ))}
            </div>
          </section>
        );
      })}
      {filtered.length === 0 && <p className="mt-12 text-center text-zinc-500">No lessons match these filters.</p>}
    </div>
  );
}
