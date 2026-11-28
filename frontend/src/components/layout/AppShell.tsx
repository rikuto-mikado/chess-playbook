import { useState, type FormEvent, type ReactNode } from "react";
import { Icon, type IconName } from "../ui/Icon";
import { href, navigate, type Route } from "../../hooks/useHashRoute";

const NAV: { label: string; to: string; icon: IconName; match: (r: Route) => boolean }[] = [
  { label: "Home", to: href.home(), icon: "home", match: (r) => r.name === "home" },
  { label: "Openings", to: href.category("opening"), icon: "book", match: (r) => r.name === "category" && r.category === "opening" },
  { label: "Tactics", to: href.category("tactics"), icon: "bolt", match: (r) => r.name === "category" && r.category === "tactics" },
  { label: "Endgames", to: href.category("endgame"), icon: "crown", match: (r) => r.name === "category" && r.category === "endgame" },
  { label: "Saved", to: href.saved(), icon: "bookmark", match: (r) => r.name === "saved" },
];

function SearchBox({ initial = "", onDone }: { initial?: string; onDone?: () => void }) {
  const [q, setQ] = useState(initial);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(href.search(q.trim()));
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search lessons, ECO, motifs…"
        aria-label="Search lessons"
        className="h-10 w-full rounded-lg bg-zinc-900 pl-9 pr-3 text-[16px] text-zinc-100 ring-1 ring-zinc-800 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 sm:text-sm"
      />
    </form>
  );
}

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const inLesson = route.name === "lesson";
  return (
    <div className="flex min-h-dvh flex-col">
      <header className={`sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur ${inLesson ? "hidden lg:block" : ""}`}>
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4 lg:px-6">
          <a href={href.home()} className="flex items-center gap-2 font-bold tracking-tight text-white">
            <span className="grid h-7 w-7 grid-cols-2 grid-rows-2 overflow-hidden rounded-md ring-1 ring-zinc-700">
              <span className="bg-emerald-400" />
              <span className="bg-zinc-700" />
              <span className="bg-zinc-700" />
              <span className="bg-emerald-400" />
            </span>
            CheckmateBox
          </a>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
            {NAV.slice(1, 4).map((n) => (
              <a
                key={n.label}
                href={n.to}
                aria-current={n.match(route) ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-sm font-medium ${n.match(route) ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-100"}`}
              >
                {n.label}
              </a>
            ))}
            <a href={href.glossary()} className={`rounded-md px-3 py-2 text-sm font-medium ${route.name === "glossary" ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-zinc-100"}`}>
              Glossary
            </a>
          </nav>
          <div className="ml-auto hidden w-72 md:block">
            <SearchBox key={route.name === "search" ? route.q : ""} initial={route.name === "search" ? route.q : ""} />
          </div>
          <a href={href.saved()} className="hidden h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white md:flex" aria-label="Saved lessons">
            <Icon name="bookmark" />
          </a>
          <a href={href.settings()} className="hidden h-10 w-10 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white md:flex" aria-label="Settings">
            <Icon name="settings" />
          </a>
          <div className="ml-auto flex items-center gap-1 md:hidden">
            <button type="button" onClick={() => setSearchOpen((s) => !s)} className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800" aria-label="Search" aria-expanded={searchOpen}>
              <Icon name="search" />
            </button>
            <a href={href.settings()} className="flex h-11 w-11 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800" aria-label="Settings">
              <Icon name="settings" />
            </a>
          </div>
        </div>
        {searchOpen && (
          <div className="border-t border-zinc-800 px-4 py-2 md:hidden">
            <SearchBox onDone={() => setSearchOpen(false)} />
          </div>
        )}
      </header>

      <main className={`flex-1 ${inLesson ? "" : "pb-24 md:pb-10"}`}>{children}</main>

      {!inLesson && (
        <nav
          aria-label="Primary"
          className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-zinc-800 bg-zinc-950/95 backdrop-blur md:hidden"
        >
          <div className="grid grid-cols-5">
            {NAV.map((n) => {
              const active = n.match(route);
              return (
                <a
                  key={n.label}
                  href={n.to}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-emerald-400" : "text-zinc-400"}`}
                >
                  <Icon name={n.icon} className="h-5 w-5" filled={n.icon === "bookmark" && active} />
                  {n.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
