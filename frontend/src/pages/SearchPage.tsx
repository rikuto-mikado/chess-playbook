import { repository } from "../lib/repository";
import { LessonCard } from "../components/ui/LessonCard";

export function SearchPage({ q }: { q: string }) {
  const results = q ? repository.listLessons({ query: q }) : [];
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6">
      <h1 className="text-2xl font-bold text-white">Search</h1>
      <p className="mt-1 text-zinc-400">
        {q ? (
          <>
            {results.length} result{results.length === 1 ? "" : "s"} for <span className="font-semibold text-zinc-200">“{q}”</span>
          </>
        ) : (
          "Type a lesson name, ECO code, motif or tag."
        )}
      </p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {results.map((l) => (
          <LessonCard key={l.id} lesson={l} />
        ))}
      </div>
    </div>
  );
}
