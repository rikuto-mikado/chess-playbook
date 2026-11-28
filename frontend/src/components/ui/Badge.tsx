import type { ReactNode } from "react";
import type { Difficulty } from "../../types";

const TONES = {
  neutral: "bg-zinc-800 text-zinc-300 ring-zinc-700",
  emerald: "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30",
  sky: "bg-sky-500/10 text-sky-300 ring-sky-500/30",
  amber: "bg-amber-500/10 text-amber-300 ring-amber-500/30",
  rose: "bg-rose-500/10 text-rose-300 ring-rose-500/30",
  violet: "bg-violet-500/10 text-violet-300 ring-violet-500/30",
} as const;

export type BadgeTone = keyof typeof TONES;

export function Badge({ children, tone = "neutral", className = "" }: { children: ReactNode; tone?: BadgeTone; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

const DIFF_TONE: Record<Difficulty, BadgeTone> = {
  beginner: "emerald",
  intermediate: "sky",
  advanced: "amber",
  master: "rose",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone={DIFF_TONE[difficulty]}>{difficulty[0].toUpperCase() + difficulty.slice(1)}</Badge>;
}
