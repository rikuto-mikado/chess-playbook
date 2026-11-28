import type { PlaybookLesson } from "../../types";
import { MiniBoard } from "../board/MiniBoard";
import { Badge, DifficultyBadge } from "./Badge";
import { Icon } from "./Icon";
import { href } from "../../hooks/useHashRoute";
import { useProgress } from "../../hooks/useProgress";

export function previewFen(lesson: PlaybookLesson): string {
  if (lesson.category === "opening" && lesson.mainLine.length) {
    return lesson.mainLine[lesson.mainLine.length - 1].fen;
  }
  return lesson.initialFen;
}

export function LessonCard({ lesson }: { lesson: PlaybookLesson }) {
  const { progress } = useProgress();
  const solved = lesson.drills.filter((d) => progress.drills[d.id]).length;
  const complete = solved === lesson.drills.length;
  return (
    <a
      href={href.lesson(lesson.id)}
      className="group flex gap-3 rounded-xl bg-zinc-900/70 p-3 ring-1 ring-zinc-800 transition hover:bg-zinc-900 hover:ring-zinc-700 [content-visibility:auto] [contain-intrinsic-size:auto_8rem]"
    >
      <div className="w-24 shrink-0 sm:w-28">
        <MiniBoard fen={previewFen(lesson)} orientation={lesson.perspective} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-zinc-100 group-hover:text-white">{lesson.title}</h3>
          {progress.bookmarks.includes(lesson.id) && <Icon name="bookmark" filled className="h-4 w-4 shrink-0 text-amber-400" />}
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{lesson.summary}</p>
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-2">
          <DifficultyBadge difficulty={lesson.difficulty} />
          {lesson.ecoCode && <Badge tone="violet">{lesson.ecoCode}</Badge>}
          <Badge tone={complete ? "emerald" : "neutral"}>
            {complete && <Icon name="check" className="h-3 w-3" />}
            {solved}/{lesson.drills.length} drills
          </Badge>
          {progress.studied[lesson.id] && <Badge tone="emerald">Studied</Badge>}
        </div>
      </div>
    </a>
  );
}
