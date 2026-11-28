import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadJson, saveJson } from "../lib/storage";

export interface DrillResult {
  solvedAt: number;
  clean: boolean; // solved with no mistakes and no hints
}

export interface ProgressState {
  drills: Record<string, DrillResult>;
  studied: Record<string, number>; // lessonId → timestamp main line finished
  bookmarks: string[];
  lastVisited: string[]; // most recent lesson ids first
}

const EMPTY: ProgressState = { drills: {}, studied: {}, bookmarks: [], lastVisited: [] };

const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === "object" && !Array.isArray(v);
const stringList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/** Stored data is untrusted (older versions, manual edits): keep only well-typed entries. */
export function sanitizeProgress(raw: unknown): ProgressState {
  const r = isRecord(raw) ? raw : {};
  const drills: Record<string, DrillResult> = {};
  if (isRecord(r.drills)) {
    for (const [id, v] of Object.entries(r.drills)) {
      if (isRecord(v) && typeof v.solvedAt === "number") drills[id] = { solvedAt: v.solvedAt, clean: v.clean === true };
    }
  }
  const studied: Record<string, number> = {};
  if (isRecord(r.studied)) {
    for (const [id, v] of Object.entries(r.studied)) if (typeof v === "number") studied[id] = v;
  }
  return { drills, studied, bookmarks: stringList(r.bookmarks), lastVisited: stringList(r.lastVisited) };
}

interface ProgressCtx {
  progress: ProgressState;
  recordDrill: (drillId: string, clean: boolean) => void;
  markStudied: (lessonId: string) => void;
  toggleBookmark: (lessonId: string) => void;
  visit: (lessonId: string) => void;
  reset: () => void;
}

const Ctx = createContext<ProgressCtx | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<ProgressState>(() => sanitizeProgress(loadJson<unknown>("progress", EMPTY)));
  useEffect(() => saveJson("progress", progress), [progress]);

  const recordDrill = useCallback((drillId: string, clean: boolean) => {
    setProgress((p) => {
      const prev = p.drills[drillId];
      return {
        ...p,
        drills: { ...p.drills, [drillId]: { solvedAt: Date.now(), clean: clean || Boolean(prev?.clean) } },
      };
    });
  }, []);
  const markStudied = useCallback((lessonId: string) => {
    setProgress((p) => (p.studied[lessonId] ? p : { ...p, studied: { ...p.studied, [lessonId]: Date.now() } }));
  }, []);
  const toggleBookmark = useCallback((lessonId: string) => {
    setProgress((p) => ({
      ...p,
      bookmarks: p.bookmarks.includes(lessonId)
        ? p.bookmarks.filter((b) => b !== lessonId)
        : [lessonId, ...p.bookmarks],
    }));
  }, []);
  const visit = useCallback((lessonId: string) => {
    setProgress((p) =>
      p.lastVisited[0] === lessonId
        ? p
        : { ...p, lastVisited: [lessonId, ...p.lastVisited.filter((x) => x !== lessonId)].slice(0, 12) },
    );
  }, []);
  const reset = useCallback(() => setProgress(EMPTY), []);

  const value = useMemo(
    () => ({ progress, recordDrill, markStudied, toggleBookmark, visit, reset }),
    [progress, recordDrill, markStudied, toggleBookmark, visit, reset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useProgress must be used inside ProgressProvider");
  return ctx;
}
