import { useSettings, type BoardThemeId } from "../hooks/useSettings";
import { useProgress } from "../hooks/useProgress";
import { MiniBoard } from "../components/board/MiniBoard";

const THEMES: { id: BoardThemeId; name: string }[] = [
  { id: "slate", name: "Tournament Slate" },
  { id: "wood", name: "Classic Wood" },
  { id: "emerald", name: "Emerald" },
];

const PREVIEW = "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4";

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block text-sm font-medium text-zinc-100">{label}</span>
        <span className="block text-xs text-zinc-500">{desc}</span>
      </span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-zinc-700 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-emerald-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400" />
    </label>
  );
}

export function SettingsPage() {
  const { settings, update } = useSettings();
  const { reset } = useProgress();
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      <h2 className="mt-6 mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Board theme</h2>
      <div className="grid grid-cols-3 gap-3">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => update({ boardTheme: t.id })}
            aria-pressed={settings.boardTheme === t.id}
            className={`rounded-xl p-2 text-left ring-2 transition ${settings.boardTheme === t.id ? "ring-emerald-500" : "ring-transparent hover:ring-zinc-700"}`}
          >
            <MiniBoard fen={PREVIEW} theme={t.id} />
            <span className="mt-2 block text-center text-xs font-medium text-zinc-300 sm:text-sm">{t.name}</span>
          </button>
        ))}
      </div>
      <h2 className="mt-8 mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Preferences</h2>
      <div className="divide-y divide-zinc-800 rounded-xl bg-zinc-900/60 ring-1 ring-zinc-800">
        <Toggle label="Legal move hints" desc="Show destination dots and capture rings." checked={settings.showLegalMoves} onChange={(v) => update({ showLegalMoves: v })} />
        <Toggle label="Coordinates" desc="Show file and rank labels on the board." checked={settings.showCoordinates} onChange={(v) => update({ showCoordinates: v })} />
        <Toggle label="Animations" desc="Slide pieces when stepping through moves." checked={settings.animate} onChange={(v) => update({ animate: v })} />
        <Toggle label="Sound" desc="Subtle sounds for moves and drill feedback." checked={settings.sound} onChange={(v) => update({ sound: v })} />
      </div>
      <h2 className="mt-8 mb-3 text-sm font-semibold uppercase tracking-wider text-zinc-500">Progress</h2>
      <button
        type="button"
        onClick={() => {
          if (window.confirm("Reset all drill progress, studied lessons and bookmarks?")) reset();
        }}
        className="min-h-11 rounded-lg bg-rose-600/15 px-4 text-sm font-semibold text-rose-300 ring-1 ring-rose-500/40 hover:bg-rose-600/25"
      >
        Reset progress
      </button>
    </div>
  );
}

