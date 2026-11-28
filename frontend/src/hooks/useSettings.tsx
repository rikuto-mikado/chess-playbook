import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { loadJson, saveJson } from "../lib/storage";

export type BoardThemeId = "slate" | "wood" | "emerald";

export interface Settings {
  boardTheme: BoardThemeId;
  showCoordinates: boolean;
  showLegalMoves: boolean;
  animate: boolean;
  sound: boolean;
}

const DEFAULTS: Settings = {
  boardTheme: "slate",
  showCoordinates: true,
  showLegalMoves: true,
  animate: true,
  sound: false,
};

const THEMES: readonly BoardThemeId[] = ["slate", "wood", "emerald"];

/** Stored data is untrusted (older versions, manual edits): keep only well-typed fields. */
export function sanitizeSettings(raw: unknown): Settings {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const bool = (k: keyof Settings) => (typeof r[k] === "boolean" ? (r[k] as boolean) : (DEFAULTS[k] as boolean));
  return {
    boardTheme: THEMES.includes(r.boardTheme as BoardThemeId) ? (r.boardTheme as BoardThemeId) : DEFAULTS.boardTheme,
    showCoordinates: bool("showCoordinates"),
    showLegalMoves: bool("showLegalMoves"),
    animate: bool("animate"),
    sound: bool("sound"),
  };
}

interface SettingsCtx {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
}

const Ctx = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => sanitizeSettings(loadJson<unknown>("settings", DEFAULTS)));
  useEffect(() => saveJson("settings", settings), [settings]);
  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  const value = useMemo(() => ({ settings, update }), [settings, update]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsCtx {
  const ctx = useContext(Ctx);
  if (!ctx) return { settings: DEFAULTS, update: () => {} };
  return ctx;
}
