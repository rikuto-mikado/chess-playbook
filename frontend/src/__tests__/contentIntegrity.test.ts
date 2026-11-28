/**
 * Content integrity: every lesson, move node and drill is replayed through chess.js.
 * See CLAUDE.md §7 — these checks are mandatory quality gates.
 */
import { Chess } from "chess.js";
import { ALL_LESSONS } from "../data";
import { SUBCATEGORIES } from "../data/taxonomy";
import { GLOSSARY } from "../data/glossary";
import { chainToArray, indexLesson } from "../lib/moveTree";
import { CHECKMATE_TAG, validateLesson } from "../lib/validate";
import { stripAnnotation } from "../lib/chess";
import type { MoveNode } from "../types";

function walk(nodes: MoveNode[], fn: (n: MoveNode) => void) {
  for (const n of nodes) {
    fn(n);
    for (const v of n.variations ?? []) walk(chainToArray(v), fn);
  }
}

describe("content registry", () => {
  it("has lessons in every category", () => {
    for (const c of ["opening", "tactics", "endgame"] as const) {
      expect(ALL_LESSONS.filter((l) => l.category === c).length).toBeGreaterThan(0);
    }
  });

  it("lesson ids are globally unique", () => {
    const ids = ALL_LESSONS.map((l) => l.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("drill ids are globally unique", () => {
    const ids = ALL_LESSONS.flatMap((l) => l.drills.map((d) => d.id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("move node ids are globally unique", () => {
    const ids: string[] = [];
    for (const l of ALL_LESSONS) walk(l.mainLine, (n) => ids.push(n.id));
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("every lesson uses a known sub-category matching its category", () => {
    for (const l of ALL_LESSONS) {
      const sub = SUBCATEGORIES.find((s) => s.id === l.subCategory);
      expect(sub, `${l.id} → ${l.subCategory}`).toBeDefined();
      expect(sub!.category, l.id).toBe(l.category);
    }
  });

  it("relatedIds point at existing lessons", () => {
    const ids = new Set(ALL_LESSONS.map((l) => l.id));
    for (const l of ALL_LESSONS) {
      for (const r of l.relatedIds ?? []) expect(ids.has(r), `${l.id} → ${r}`).toBe(true);
    }
  });

  it("every lesson has key ideas, tags and at least one drill", () => {
    for (const l of ALL_LESSONS) {
      expect(l.keyIdeas.length, l.id).toBeGreaterThan(0);
      expect(l.tags.length, l.id).toBeGreaterThan(0);
      expect(l.drills.length, l.id).toBeGreaterThan(0);
      expect(l.mainLine.length, l.id).toBeGreaterThan(0);
    }
  });

  it("every lesson is JSON-serialisable (REST-ready)", () => {
    for (const l of ALL_LESSONS) expect(JSON.parse(JSON.stringify(l))).toEqual(l);
  });

  it("glossary terms are unique", () => {
    const terms = GLOSSARY.map((g) => g.term.toLowerCase());
    expect(terms.filter((t, i) => terms.indexOf(t) !== i)).toEqual([]);
  });
});

describe.each(ALL_LESSONS.map((l) => [l.id, l] as const))("lesson %s", (_id, lesson) => {
  it("initialFen and every stored MoveNode.fen load in chess.js", () => {
    expect(() => new Chess(lesson.initialFen)).not.toThrow();
    walk(lesson.mainLine, (n) => expect(() => new Chess(n.fen), n.id).not.toThrow());
  });

  it("every SAN is legal and every FEN matches a fresh replay (main line + variations)", () => {
    // Independent replay — does not reuse the builder.
    const replay = (seq: MoveNode[], start: string) => {
      const chess = new Chess(start);
      for (const n of seq) {
        const before = chess.fen();
        for (const v of n.variations ?? []) replay(chainToArray(v), before);
        expect(() => chess.move(stripAnnotation(n.san)), `${n.id} ${n.san} @ ${before}`).not.toThrow();
        expect(chess.fen(), n.id).toBe(n.fen);
      }
    };
    replay(lesson.mainLine, lesson.initialFen);
  });

  it("move tree indexes cleanly", () => {
    expect(() => indexLesson(lesson)).not.toThrow();
  });

  it("drills: playerSide to move, every solution move and reply legal", () => {
    for (const d of lesson.drills) {
      const chess = new Chess(d.initialFen);
      expect(chess.turn(), d.id).toBe(d.playerSide);
      d.solutionLine.forEach((s, i) => {
        for (const alt of s.alternatives ?? []) {
          const probe = new Chess(chess.fen());
          expect(() => probe.move(stripAnnotation(alt)), `${d.id} alt ${alt}`).not.toThrow();
          if (s.opponentReplySan) expect(() => probe.move(stripAnnotation(s.opponentReplySan!)), `${d.id} reply after alt ${alt}`).not.toThrow();
        }
        expect(() => chess.move(stripAnnotation(s.san)), `${d.id} step ${i + 1} ${s.san} @ ${chess.fen()}`).not.toThrow();
        if (s.opponentReplySan) {
          expect(() => chess.move(stripAnnotation(s.opponentReplySan!)), `${d.id} reply ${s.opponentReplySan} @ ${chess.fen()}`).not.toThrow();
        } else {
          expect(i, `${d.id}: only the final step may omit a reply`).toBe(d.solutionLine.length - 1);
        }
      });
    }
  });

  if (lesson.tags.includes(CHECKMATE_TAG)) {
    it("checkmate lesson: main line and every drill end in checkmate", () => {
      const last = lesson.mainLine[lesson.mainLine.length - 1];
      expect(new Chess(last.fen).isCheckmate(), `main line end ${last.fen}`).toBe(true);
      for (const d of lesson.drills) {
        const chess = new Chess(d.initialFen);
        for (const s of d.solutionLine) {
          chess.move(stripAnnotation(s.san));
          if (s.opponentReplySan) chess.move(stripAnnotation(s.opponentReplySan));
        }
        expect(chess.isCheckmate(), `${d.id} ends ${chess.fen()}`).toBe(true);
      }
    });
  }

  it("passes the shared validator with zero errors", () => {
    expect(validateLesson(lesson)).toEqual([]);
  });
});
