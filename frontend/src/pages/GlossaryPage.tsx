import { useState } from "react";
import { GLOSSARY } from "../data/glossary";

export function GlossaryPage() {
  const [q, setQ] = useState("");
  const entries = [...GLOSSARY]
    .sort((a, b) => a.term.localeCompare(b.term))
    .filter((e) => !q || `${e.term} ${e.definition}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-bold text-white">Glossary</h1>
      <p className="mt-1 text-zinc-400">Chess terminology used throughout CheckmateBox.</p>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter terms…"
        aria-label="Filter glossary"
        className="mt-4 h-11 w-full rounded-lg bg-zinc-900 px-3 text-[16px] text-zinc-100 ring-1 ring-zinc-800 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm"
      />
      <dl className="mt-5 divide-y divide-zinc-800 rounded-xl bg-zinc-900/50 ring-1 ring-zinc-800">
        {entries.map((e) => (
          <div key={e.term} className="px-4 py-3">
            <dt className="font-semibold text-emerald-300">
              {e.term}
            </dt>
            <dd className="mt-1 text-sm leading-relaxed text-zinc-300">{e.definition}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
