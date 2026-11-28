import type { PlaybookLesson } from "../../types";
import { Collapsible } from "../ui/Collapsible";
import { repository } from "../../lib/repository";
import { href } from "../../hooks/useHashRoute";
import { GlossaryText } from "../ui/GlossaryText";

export function LessonInfo({ lesson }: { lesson: PlaybookLesson }) {
  const related = (lesson.relatedIds ?? []).map((id) => repository.getLesson(id)).filter(Boolean);
  return (
    <div className="space-y-3">
      <p className="text-[15px] leading-relaxed text-zinc-300">
        <GlossaryText text={lesson.summary} />
      </p>
      <Collapsible title="Key ideas" accent="text-emerald-300">
        <ul className="space-y-2">
          {lesson.keyIdeas.map((k, i) => (
            <li key={i} className="flex gap-2 text-sm leading-relaxed text-zinc-300">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
              <span><GlossaryText text={k} /></span>
            </li>
          ))}
        </ul>
      </Collapsible>
      {lesson.commonMistakes && lesson.commonMistakes.length > 0 && (
        <Collapsible title="Common mistakes" accent="text-rose-300" defaultOpen={false}>
          <ul className="space-y-2">
            {lesson.commonMistakes.map((k, i) => (
              <li key={i} className="flex gap-2 text-sm leading-relaxed text-zinc-300">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                <span><GlossaryText text={k} /></span>
              </li>
            ))}
          </ul>
        </Collapsible>
      )}
      {related.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Related</h3>
          <div className="flex flex-wrap gap-2">
            {related.map((r) => (
              <a key={r!.id} href={href.lesson(r!.id)} className="rounded-lg bg-zinc-800 px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-700">
                {r!.title}
              </a>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        {lesson.tags.map((t) => (
          <a key={t} href={href.search(t)} className="rounded bg-zinc-900 px-2 py-1 text-xs text-zinc-400 ring-1 ring-zinc-800 hover:text-zinc-200">
            #{t}
          </a>
        ))}
      </div>
    </div>
  );
}
