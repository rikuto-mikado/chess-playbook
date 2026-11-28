/**
 * Data repository / adapter layer.
 *
 * UI components talk to `ContentRepository`, never to the static data modules directly.
 * In Phase 2 a `RestRepository` can implement the same interface against
 * `/api/v1/lessons/` and `/api/v1/drills/` without touching components.
 */
import type { CategoryType, DrillExercise, PlaybookLesson } from "../types";
import { ALL_LESSONS } from "../data";

export interface LessonFilter {
  category?: CategoryType;
  subCategory?: string;
  difficulty?: PlaybookLesson["difficulty"];
  query?: string;
}

export interface ContentRepository {
  listLessons(filter?: LessonFilter): PlaybookLesson[];
  getLesson(id: string): PlaybookLesson | undefined;
  getDrill(id: string): { lesson: PlaybookLesson; drill: DrillExercise } | undefined;
  allTags(): string[];
}

function haystack(l: PlaybookLesson): string {
  return [l.title, l.summary, l.ecoCode ?? "", l.subCategory, ...l.tags, ...l.keyIdeas].join(" ").toLowerCase();
}

export function matchesQuery(l: PlaybookLesson, query: string): boolean {
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const h = haystack(l);
  return terms.every((t) => h.includes(t));
}

export function createStaticRepository(lessons: PlaybookLesson[]): ContentRepository {
  const byId = new Map(lessons.map((l) => [l.id, l]));
  const drills = new Map<string, { lesson: PlaybookLesson; drill: DrillExercise }>();
  for (const l of lessons) for (const d of l.drills) drills.set(d.id, { lesson: l, drill: d });
  return {
    listLessons(filter = {}) {
      return lessons.filter(
        (l) =>
          (!filter.category || l.category === filter.category) &&
          (!filter.subCategory || l.subCategory === filter.subCategory) &&
          (!filter.difficulty || l.difficulty === filter.difficulty) &&
          (!filter.query || matchesQuery(l, filter.query)),
      );
    },
    getLesson: (id) => byId.get(id),
    getDrill: (id) => drills.get(id),
    allTags: () => [...new Set(lessons.flatMap((l) => l.tags))].sort(),
  };
}

export const repository: ContentRepository = createStaticRepository(ALL_LESSONS);
