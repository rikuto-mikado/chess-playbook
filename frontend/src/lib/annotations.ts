import type { AnnotationColor, BoardArrow, SquareHighlight } from "../types";

const COLOR_CODES: Record<string, AnnotationColor> = { G: "green", R: "red", B: "blue", Y: "yellow" };

/**
 * Compact arrow shorthand used by content authors:
 * "Ge2e4 Rf7f2" → green e2→e4, red f7→f2. Color prefix defaults to green.
 */
export function arrows(spec: string): BoardArrow[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = /^([GRBY])?([a-h][1-8])([a-h][1-8])$/.exec(tok);
      if (!m) throw new Error(`Bad arrow token "${tok}"`);
      return { color: COLOR_CODES[m[1] ?? "G"], from: m[2], to: m[3] };
    });
}

/**
 * Compact highlight shorthand: "Rf7 Gd5:outpost" → red f7, green d5 labelled "outpost".
 */
export function highlights(spec: string): SquareHighlight[] {
  return spec
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const m = /^([GRBY])?([a-h][1-8])(?::(.+))?$/.exec(tok);
      if (!m) throw new Error(`Bad highlight token "${tok}"`);
      const h: SquareHighlight = { color: COLOR_CODES[m[1] ?? "G"], square: m[2] };
      if (m[3]) h.label = m[3].replace(/_/g, " ");
      return h;
    });
}
