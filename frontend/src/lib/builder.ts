/**
 * Authoring helpers for chess content.
 *
 * Content modules describe lines with compact SAN specs; the builder replays every move
 * through chess.js to compute the resulting FEN, so `MoveNode.fen` can never drift from
 * the SAN that produced it. The content-integrity test suite independently replays every
 * line again from scratch to guarantee legality and FEN consistency.
 */
import type {
  DrillExercise,
  DrillStep,
  MoveAnnotation,
  MoveNode,
  PlaybookLesson,
  Side,
} from "../types";
import { arrows, highlights } from "./annotations";
import { START_FEN, applySan, sideToMove } from "./chess";

export interface MoveExtra {
  /** Arrow shorthand, e.g. "Ge2e4 Rf7f2". */
  a?: string;
  /** Highlight shorthand, e.g. "Rf7 Gd5:outpost". */
  h?: string;
  /** Alternatives to THIS move; each is a sequence of specs starting from the same position. */
  vars?: MoveSpec[][];
}

/**
 * A move spec is either:
 * - a plain SAN string (whitespace-separated SANs expand into several un-annotated moves), or
 * - a tuple [san, comment?, extra?] or [san, extra]. SAN may carry a trailing annotation ("Bxf7+!").
 */
export type MoveSpec = string | [string, string?, MoveExtra?] | [string, MoveExtra];

type MoveTuple = [string, string?, MoveExtra?];

const ANNOTATION_RE = /(!!|\?\?|!\?|\?!|!|\?)$/;

function splitAnnotation(raw: string): { san: string; annotation?: MoveAnnotation } {
  const m = ANNOTATION_RE.exec(raw);
  if (!m) return { san: raw };
  return { san: raw.slice(0, -m[1].length), annotation: m[1] as MoveAnnotation };
}

function expand(specs: MoveSpec[]): MoveTuple[] {
  const out: MoveTuple[] = [];
  for (const s of specs) {
    if (typeof s === "string") {
      for (const tok of s.trim().split(/\s+/).filter(Boolean)) out.push([tok]);
    } else if (s.length === 2 && typeof s[1] === "object") {
      out.push([s[0], undefined, s[1]]);
    } else {
      out.push(s as MoveTuple);
    }
  }
  return out;
}

function makeNode(id: string, fenBefore: string, spec: MoveTuple): MoveNode {
  const [raw, comment, extra] = spec;
  const { san, annotation } = splitAnnotation(raw);
  const applied = applySan(fenBefore, san);
  const node: MoveNode = { id, san: applied.san, fen: applied.fen };
  if (comment) node.comment = comment;
  if (annotation) node.annotation = annotation;
  if (extra?.a) node.arrows = arrows(extra.a);
  if (extra?.h) node.highlights = highlights(extra.h);
  if (extra?.vars?.length) {
    node.variations = extra.vars.map((v, k) => buildChain(`${id}v${k + 1}`, fenBefore, v));
  }
  return node;
}

/** Build a variation as a linked chain (head node with `next` links). */
export function buildChain(prefix: string, startFen: string, specs: MoveSpec[]): MoveNode {
  const nodes = buildLine(prefix, startFen, specs);
  if (nodes.length === 0) throw new Error(`Empty variation at ${prefix}`);
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].next = nodes[i + 1];
  return nodes[0];
}

/** Build a main line as an ordered array of nodes. */
export function buildLine(prefix: string, startFen: string, specs: MoveSpec[]): MoveNode[] {
  const out: MoveNode[] = [];
  let fen = startFen;
  expand(specs).forEach((spec, i) => {
    let node: MoveNode;
    try {
      node = makeNode(`${prefix}-${i + 1}`, fen, spec);
    } catch (e) {
      throw new Error(`[${prefix}] move #${i + 1}: ${(e as Error).message}`);
    }
    out.push(node);
    fen = node.fen;
  });
  return out;
}

export interface DrillSpec extends Omit<DrillExercise, "id" | "playerSide" | "arrowsOnHint"> {
  id?: string;
  playerSide?: Side;
  /** Arrow shorthand shown when the user asks for a hint. */
  hintArrows?: string;
}

export interface LessonSpec
  extends Omit<
    PlaybookLesson,
    "initialFen" | "mainLine" | "drills" | "initialArrows" | "initialHighlights"
  > {
  initialFen?: string;
  /** Intro arrows/highlights on the initial position (shorthand). */
  a?: string;
  h?: string;
  line: MoveSpec[];
  drills: DrillSpec[];
}

export function step(
  san: string,
  opponentReplySan?: string,
  hint?: string,
  explanation?: string,
  alternatives?: string[],
): DrillStep {
  const s: DrillStep = { san };
  if (opponentReplySan) s.opponentReplySan = opponentReplySan;
  if (hint) s.hint = hint;
  if (explanation) s.explanation = explanation;
  if (alternatives?.length) s.alternatives = alternatives;
  return s;
}

export function defineLesson(spec: LessonSpec): PlaybookLesson {
  const { line, drills, a, h, initialFen = START_FEN, ...rest } = spec;
  const lesson: PlaybookLesson = {
    ...rest,
    initialFen,
    mainLine: buildLine(spec.id, initialFen, line),
    drills: drills.map((d, i) => {
      const { hintArrows, playerSide, id, ...drillRest } = d;
      const drill: DrillExercise = {
        ...drillRest,
        id: id ?? `${spec.id}-drill-${i + 1}`,
        playerSide: playerSide ?? sideToMove(d.initialFen),
      };
      if (hintArrows) drill.arrowsOnHint = arrows(hintArrows);
      return drill;
    }),
  };
  if (a) lesson.initialArrows = arrows(a);
  if (h) lesson.initialHighlights = highlights(h);
  return lesson;
}

/** FEN reached after playing a SAN sequence from a start position (authoring convenience). */
export function fenAfter(sans: string, startFen: string = START_FEN): string {
  let fen = startFen;
  for (const san of sans.trim().split(/\s+/).filter(Boolean)) fen = applySan(fen, san).fen;
  return fen;
}
