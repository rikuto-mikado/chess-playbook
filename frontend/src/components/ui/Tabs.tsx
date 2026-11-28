import type { ReactNode } from "react";

export interface TabDef<T extends string> {
  id: T;
  label: ReactNode;
  count?: number;
}

export function Tabs<T extends string>({
  tabs,
  active,
  onChange,
  className = "",
}: {
  tabs: TabDef<T>[];
  active: T;
  onChange: (id: T) => void;
  className?: string;
}) {
  return (
    <div role="tablist" className={`flex gap-1 rounded-lg bg-zinc-900 p-1 ring-1 ring-zinc-800 ${className}`}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          type="button"
          aria-selected={active === t.id}
          onClick={() => onChange(t.id)}
          className={`flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
            active === t.id ? "bg-zinc-700/80 text-white shadow" : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          {t.label}
          {t.count !== undefined && (
            <span className="rounded bg-zinc-800 px-1.5 text-[11px] text-zinc-400">{t.count}</span>
          )}
        </button>
      ))}
    </div>
  );
}
