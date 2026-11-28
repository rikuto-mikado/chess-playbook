import { buildLine, defineLesson, fenAfter } from "../lib/builder";
import { arrows, highlights } from "../lib/annotations";
import { START_FEN } from "../lib/chess";
import { childrenOf, fenAt, indexLesson, lineEnd, moveLabel, nextId, pathTo, prevId } from "../lib/moveTree";

const lesson = defineLesson({
  id: "t-lesson",
  category: "opening",
  subCategory: "principles",
  title: "t",
  difficulty: "beginner",
  perspective: "w",
  summary: "s",
  keyIdeas: ["k"],
  tags: ["principles"],
  line: [
    "e4 e5",
    ["Nf3", "dev", { a: "Gg1f3", vars: [[["Bc4"], ["Nf6"]], [["f4!?"]]] }],
    ["Nc6", { vars: [[["d6"], ["d4"]]] }],
  ],
  drills: [{ title: "d", prompt: "p", initialFen: START_FEN, solutionLine: [{ san: "e4" }] }],
});

describe("builder", () => {
  it("computes FENs and parses annotations", () => {
    expect(lesson.mainLine.map((n) => n.san)).toEqual(["e4", "e5", "Nf3", "Nc6"]);
    expect(lesson.mainLine[2].variations?.[1].annotation).toBe("!?");
    expect(lesson.mainLine[3].fen).toBe(fenAfter("e4 e5 Nf3 Nc6"));
    expect(lesson.drills[0].id).toBe("t-lesson-drill-1");
    expect(lesson.drills[0].playerSide).toBe("w");
  });

  it("throws a descriptive error for illegal moves", () => {
    expect(() => buildLine("x", START_FEN, ["e4", "e4"])).toThrow(/x.*#2.*Illegal move "e4"/);
  });

  it("parses arrow/highlight shorthand", () => {
    expect(arrows("Ge2e4 Rf7f2")).toEqual([
      { color: "green", from: "e2", to: "e4" },
      { color: "red", from: "f7", to: "f2" },
    ]);
    expect(highlights("Yd5:outpost")).toEqual([{ color: "yellow", square: "d5", label: "outpost" }]);
    expect(() => arrows("Gz9a1")).toThrow();
  });
});

describe("move tree", () => {
  const idx = indexLesson(lesson);

  it("orders principal continuation first, then alternatives", () => {
    const e5 = idx.mainLineIds[1];
    expect(childrenOf(idx, e5).map((id) => idx.nodes.get(id)!.node.san)).toEqual(["Nf3", "Bc4", "f4"]);
  });

  it("navigates forward/back/end", () => {
    expect(nextId(idx, null)).toBe(idx.mainLineIds[0]);
    expect(prevId(idx, idx.mainLineIds[0])).toBeNull();
    expect(lineEnd(idx, null)).toBe(idx.mainLineIds[3]);
    const bc4 = childrenOf(idx, idx.mainLineIds[1])[1];
    expect(lineEnd(idx, bc4)).not.toBe(idx.mainLineIds[3]);
    expect(idx.nodes.get(lineEnd(idx, bc4)!)!.node.san).toBe("Nf6");
    expect(pathTo(idx, lineEnd(idx, bc4)).length).toBe(4);
  });

  it("variation FENs are computed from the branch point", () => {
    const bc4 = childrenOf(idx, idx.mainLineIds[1])[1];
    expect(fenAt(idx, bc4)).toBe(fenAfter("e4 e5 Bc4"));
  });

  it("labels moves with numbers", () => {
    const e5 = idx.nodes.get(idx.mainLineIds[1])!;
    expect(moveLabel(e5, true)).toBe("1... e5");
    expect(moveLabel(e5, false)).toBe("e5");
    expect(moveLabel(idx.nodes.get(idx.mainLineIds[2])!, false)).toBe("2. Nf3");
  });
});
