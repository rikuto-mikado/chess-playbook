import { useMemo, type ReactNode } from "react";
import { GLOSSARY } from "../../data/glossary";

const TERMS = [...GLOSSARY].sort((a, b) => b.term.length - a.term.length);
const RE = new RegExp(`\\b(${TERMS.map((t) => t.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "i");

/**
 * Renders text with the first occurrence of each glossary term underlined.
 * Hover (desktop) or tap/focus (mobile) reveals the definition.
 */
export function GlossaryText({ text }: { text: string }) {
  const parts = useMemo(() => {
    const out: ReactNode[] = [];
    const used = new Set<string>();
    let rest = text;
    let key = 0;
    while (rest) {
      const m = RE.exec(rest);
      if (!m) {
        out.push(rest);
        break;
      }
      const entry = TERMS.find((t) => t.term.toLowerCase() === m[1].toLowerCase());
      const before = rest.slice(0, m.index);
      if (before) out.push(before);
      if (entry && !used.has(entry.term)) {
        used.add(entry.term);
        out.push(
          <span
            key={key++}
            tabIndex={0}
            className="group relative cursor-help underline decoration-zinc-500 decoration-dotted underline-offset-4 outline-none focus-visible:decoration-emerald-400"
          >
            {m[1]}
            <span
              role="tooltip"
              className="pointer-events-none invisible absolute bottom-full left-1/2 z-50 mb-2 w-64 max-w-[80vw] -translate-x-1/2 rounded-lg bg-zinc-800 p-2.5 text-xs leading-snug text-zinc-200 opacity-0 shadow-xl ring-1 ring-zinc-700 transition-opacity group-hover:visible group-hover:opacity-100 group-focus:visible group-focus:opacity-100"
            >
              <strong className="text-emerald-300">{entry.term}</strong>
              <br />
              {entry.definition}
            </span>
          </span>,
        );
      } else {
        out.push(m[1]);
      }
      rest = rest.slice(m.index + m[1].length);
    }
    return out;
  }, [text]);
  return <>{parts}</>;
}
