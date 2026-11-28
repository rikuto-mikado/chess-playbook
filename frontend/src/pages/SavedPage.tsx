import { repository } from "../lib/repository";
import { LessonCard } from "../components/ui/LessonCard";
import { useProgress } from "../hooks/useProgress";
import type { PlaybookLesson } from "../types";

export function SavedPage() {
  const { progress } = useProgress();
  const resolve = (ids: string[]) => ids.map((id) => repository.getLesson(id)).filter((l): l is PlaybookLesson => Boolean(l));
  const saved = resolve(progress.bookmarks);
  const recent = resolve(progress.lastVisited);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6">
      <h1 className="text-2xl font-bold text-white">Saved</h1>
      <section className="mt-5">
        <h2 className="mb-3 text-lg font-semibold text-zinc-100">Bookmarks</h2>
        {saved.length ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{saved.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
        ) : (
          <p className="text-zinc-500">Tap the bookmark icon on any lesson to keep it here.</p>
        )}
      </section>
      {recent.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold text-zinc-100">Recently studied</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{recent.map((l) => <LessonCard key={l.id} lesson={l} />)}</div>
        </section>
      )}
    </div>
  );
}
