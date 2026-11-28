import { useEffect, useState } from "react";

export type Route =
  | { name: "home" }
  | { name: "category"; category: "opening" | "tactics" | "endgame" }
  | { name: "lesson"; id: string; mode: "study" | "drill" }
  | { name: "glossary" }
  | { name: "saved" }
  | { name: "settings" }
  | { name: "search"; q: string }
  | { name: "notFound" };

/** decodeURIComponent that never throws on malformed escapes (e.g. a hand-edited URL). */
function safeDecode(s: string): string {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#/, "") || "/";
  const [path, query = ""] = clean.split("?");
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(query);
  } catch {
    params = new URLSearchParams();
  }
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return { name: "home" };
  switch (parts[0]) {
    case "openings":
      return { name: "category", category: "opening" };
    case "tactics":
      return { name: "category", category: "tactics" };
    case "endgames":
      return { name: "category", category: "endgame" };
    case "lesson":
      return parts[1]
        ? { name: "lesson", id: safeDecode(parts[1]), mode: parts[2] === "drill" ? "drill" : "study" }
        : { name: "notFound" };
    case "glossary":
      return { name: "glossary" };
    case "saved":
      return { name: "saved" };
    case "settings":
      return { name: "settings" };
    case "search":
      return { name: "search", q: params.get("q") ?? "" };
    default:
      return { name: "notFound" };
  }
}

export const href = {
  home: () => "#/",
  category: (c: "opening" | "tactics" | "endgame") =>
    c === "opening" ? "#/openings" : c === "tactics" ? "#/tactics" : "#/endgames",
  lesson: (id: string, mode: "study" | "drill" = "study") =>
    `#/lesson/${encodeURIComponent(id)}${mode === "drill" ? "/drill" : ""}`,
  glossary: () => "#/glossary",
  saved: () => "#/saved",
  settings: () => "#/settings",
  search: (q: string) => `#/search?q=${encodeURIComponent(q)}`,
};

export function navigate(to: string, replace = false): void {
  if (replace) window.history.replaceState(null, "", to);
  else window.history.pushState(null, "", to);
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    window.addEventListener("popstate", onChange);
    return () => {
      window.removeEventListener("hashchange", onChange);
      window.removeEventListener("popstate", onChange);
    };
  }, []);
  return route;
}
