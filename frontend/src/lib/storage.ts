/** Safe localStorage access (private mode / blocked storage never breaks the app). */
const PREFIX = "chess-playbook:";

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw ? ({ ...fallbackObject(fallback), ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function fallbackObject<T>(v: T): object {
  return v && typeof v === "object" && !Array.isArray(v) ? (v as object) : {};
}

export function saveJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable — ignore */
  }
}
