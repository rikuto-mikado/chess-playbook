import { useEffect, useRef } from "react";

export type ShortcutMap = Partial<Record<"ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "f" | "h" | " ", () => void>>;

/** Global desktop shortcuts. Ignored while typing in inputs. */
export function useKeyboardShortcuts(map: ShortcutMap, enabled = true): void {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      // Space activates focused controls natively; don't double-handle it.
      if (key === " " && t && (t.closest("button, a, summary, select, [role='grid']") !== null)) return;
      const fn = ref.current[key as keyof ShortcutMap];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}
