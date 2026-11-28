import { act, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { SettingsProvider } from "../hooks/useSettings";
import { ProgressProvider } from "../hooks/useProgress";
import { ChessBoard } from "../components/board/ChessBoard";
import { LessonPage } from "../pages/LessonPage";
import { materialBalance } from "../lib/material";
import { soundForSan } from "../lib/sound";
import { START_FEN } from "../lib/chess";
import { childrenOf, indexLesson, moveLabel } from "../lib/moveTree";
import { ALL_LESSONS } from "../data";

function wrap(ui: ReactNode) {
  return render(
    <SettingsProvider>
      <ProgressProvider>{ui}</ProgressProvider>
    </SettingsProvider>,
  );
}

beforeEach(() => localStorage.clear());

describe("materialBalance", () => {
  it("is level in the start position", () => {
    const m = materialBalance(START_FEN);
    expect(m.w).toEqual({ captured: [], advantage: 0 });
    expect(m.b).toEqual({ captured: [], advantage: 0 });
  });

  it("reports net captured pieces and the advantage for the side ahead", () => {
    // White has captured a knight and a pawn; Black has captured a pawn.
    const m = materialBalance("r1bqkb1r/pppp1ppp/5n2/8/4P3/8/PPP2PPP/RNBQKBNR w KQkq - 0 5");
    expect(m.w.captured).toEqual(["n"]);
    expect(m.w.advantage).toBe(3);
    expect(m.b.captured).toEqual([]);
    expect(m.b.advantage).toBe(0);
  });

  it("handles composed endgames and promotions", () => {
    expect(materialBalance("8/8/8/4k3/8/8/8/4KQ2 w - - 0 1").w).toEqual({ captured: ["q"], advantage: 9 });
    // Two white queens vs a black rook: imbalance shows both piece types.
    const m = materialBalance("4k3/8/8/8/8/8/1r6/QQ2K3 w - - 0 1");
    expect(m.w.captured).toEqual(["q", "q"]);
    expect(m.b.captured).toEqual(["r"]);
    expect(m.w.advantage).toBe(13);
  });
});

describe("soundForSan", () => {
  it.each([
    ["e4", "move"],
    ["Nxe5", "capture"],
    ["exd6", "capture"],
    ["O-O", "castle"],
    ["O-O-O", "castle"],
    ["e8=Q", "promote"],
    ["bxa8=N", "promote"],
    ["Bb5+", "check"],
    ["Qh4#", "check"],
    ["O-O+", "check"],
    ["e8=Q+", "check"],
    ["Nf3!?", "move"],
  ])("%s → %s", (san, kind) => {
    expect(soundForSan(san)).toBe(kind);
  });
});

describe("touch drag ergonomics", () => {
  const SIZE = 400;
  const SQ = SIZE / 8;
  let spy: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    spy = vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({
      x: 0, y: 0, left: 0, top: 0, width: SIZE, height: SIZE, right: SIZE, bottom: SIZE, toJSON: () => ({}),
    } as DOMRect);
  });
  afterEach(() => spy.mockRestore());

  function dragE2(pointerType: "touch" | "mouse") {
    const onMove = vi.fn();
    wrap(<ChessBoard fen={START_FEN} orientation="w" movable="w" onMove={onMove} />);
    const grid = screen.getByRole("grid");
    // e2 centre = (4.5, 6.5) squares; drag towards e4 centre = (4.5, 4.5).
    fireEvent.pointerDown(grid, { pointerId: 1, pointerType, clientX: 4.5 * SQ, clientY: 6.5 * SQ, button: 0 });
    fireEvent.pointerMove(grid, { pointerId: 1, pointerType, clientX: 4.5 * SQ, clientY: 4.5 * SQ });
    return { grid, onMove };
  }

  it("lifts and enlarges the dragged piece above the finger on touch", () => {
    const { grid, onMove } = dragE2("touch");
    const piece = screen.getByTestId("drag-piece");
    expect(piece).toHaveAttribute("data-touch", "true");
    const size = parseFloat(piece.style.width);
    expect(size).toBeCloseTo(SQ * 1.25);
    const centreY = parseFloat(piece.style.top) + size / 2;
    expect(centreY).toBeCloseTo(4.5 * SQ - SQ * 0.45); // piece rides above the fingertip
    expect(screen.getByTestId("drag-target").parentElement).toHaveAttribute("data-square", "e4");
    // The drop square is still the one under the finger.
    fireEvent.pointerUp(grid, { pointerId: 1, pointerType: "touch", clientX: 4.5 * SQ, clientY: 4.5 * SQ });
    expect(onMove).toHaveBeenCalledWith("e2", "e4");
  });

  it("keeps the mouse drag piece centred on the cursor", () => {
    dragE2("mouse");
    const piece = screen.getByTestId("drag-piece");
    expect(piece).toHaveAttribute("data-touch", "false");
    const size = parseFloat(piece.style.width);
    expect(size).toBeCloseTo(SQ * 1.08);
    expect(parseFloat(piece.style.top) + size / 2).toBeCloseTo(4.5 * SQ);
  });
});

/** A lesson with a branching position (more than one child), plus that position's id. */
function findBranching() {
  for (const lesson of ALL_LESSONS) {
    const index = indexLesson(lesson);
    if (index.rootChildren.length > 1) return { lesson, index, at: null as string | null, steps: 0 };
    const main = index.mainLineIds;
    for (let i = 0; i < main.length; i++) {
      if (childrenOf(index, main[i]).length > 1) return { lesson, index, at: main[i], steps: i + 1 };
    }
  }
  throw new Error("no branching lesson");
}

describe("study mode polish", () => {
  it("renders material bars above and below the board", () => {
    wrap(<LessonPage id="fools-mate" mode="study" />);
    expect(screen.getByLabelText("Black: no material lead")).toBeInTheDocument();
    expect(screen.getByLabelText("White: no material lead")).toBeInTheDocument();
  });

  it("shows variation quick-chips at a branch and jumps into a sideline", () => {
    const { lesson, index, at, steps } = findBranching();
    wrap(<LessonPage id={lesson.id} mode="study" />);
    for (let i = 0; i < steps; i++) fireEvent.click(screen.getByLabelText("Next move (→)"));
    const group = screen.getByRole("group", { name: "Choose a line" });
    const kids = childrenOf(index, at);
    const chips = within(group).getAllByRole("button");
    expect(chips).toHaveLength(kids.length);
    const alt = index.nodes.get(kids[1])!;
    fireEvent.click(within(group).getByLabelText(`Variation: ${moveLabel(alt, true)}`));
    expect(within(screen.getByTestId("commentary")).getByText(moveLabel(alt, true))).toBeInTheDocument();
    expect(within(screen.getByTestId("commentary")).getByText("variation")).toBeInTheDocument();
  });

  it("steps through moves with horizontal swipes on the commentary card", () => {
    wrap(<LessonPage id="fools-mate" mode="study" />);
    const card = screen.getByTestId("commentary");
    const swipe = (dx: number, dy = 0) => {
      fireEvent.touchStart(card, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchEnd(card, { changedTouches: [{ clientX: 200 + dx, clientY: 100 + dy }] });
    };
    swipe(-120);
    expect(within(card).getByText("1. f3?")).toBeInTheDocument();
    swipe(-30); // too short: ignored
    expect(within(card).getByText("1. f3?")).toBeInTheDocument();
    swipe(-80, 140); // mostly vertical (scroll): ignored
    expect(within(card).getByText("1. f3?")).toBeInTheDocument();
    swipe(120);
    expect(within(card).getByText("Starting position")).toBeInTheDocument();
  });

  it("auto-plays the line and pauses at the end or on user interaction", () => {
    vi.useFakeTimers();
    try {
      const lesson = ALL_LESSONS.find((l) => l.id === "fools-mate")!;
      const total = indexLesson(lesson).mainLineIds.length;
      wrap(<LessonPage id="fools-mate" mode="study" />);
      const card = screen.getByTestId("commentary");
      fireEvent.click(screen.getByLabelText("Auto-play line (space)"));
      expect(within(card).getByText("1. f3?")).toBeInTheDocument(); // first step is immediate
      expect(screen.getByLabelText("Pause auto-play (space)")).toHaveAttribute("aria-pressed", "true");

      act(() => vi.advanceTimersByTime(1100));
      expect(within(card).queryByText("1. f3?")).not.toBeInTheDocument();

      // Manual navigation pauses.
      fireEvent.click(screen.getByLabelText("Previous move (←)"));
      expect(screen.getByLabelText("Auto-play line (space)")).toHaveAttribute("aria-pressed", "false");
      act(() => vi.advanceTimersByTime(5000));
      expect(within(card).getByText("1. f3?")).toBeInTheDocument();

      // Resume and run to the end: stops automatically.
      fireEvent.click(screen.getByLabelText("Auto-play line (space)"));
      for (let i = 0; i < total + 2; i++) act(() => vi.advanceTimersByTime(1100));
      expect(within(card).getByText("Checkmate")).toBeInTheDocument();
      expect(screen.getByLabelText("Auto-play line (space)")).toHaveAttribute("aria-pressed", "false");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("drill mode polish", () => {
  it("offers Retry / Next drill in the feedback card and a clickable solution replay", () => {
    const lesson = ALL_LESSONS.find((l) => l.id === "legals-trap")!;
    expect(lesson.drills.length).toBeGreaterThan(0);
    wrap(<LessonPage id={lesson.id} mode="drill" />);
    const drill = lesson.drills[0];
    // Reveal the solution (counts as failure → still offers Retry/Next).
    fireEvent.click(screen.getByRole("button", { name: /^Solution$/ }));
    expect(screen.getByRole("button", { name: /Retry/ })).toBeInTheDocument();
    const next = lesson.drills.length > 1 ? /Next drill/ : /Back to study/;
    expect(screen.getAllByRole("button", { name: next }).length).toBeGreaterThan(0);

    // Replay: jump to the start position.
    const replay = screen.getByLabelText("Solution replay");
    fireEvent.click(within(replay).getByRole("button", { name: "Start" }));
    expect(within(replay).getByRole("button", { name: "Start" })).toHaveAttribute("aria-current", "step");
    const grid = screen.getByRole("grid");
    const pieceCells = within(grid)
      .getAllByRole("gridcell")
      .filter((c) => /white|black/.test(c.getAttribute("aria-label") ?? ""));
    const initialCount = drill.initialFen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
    expect(pieceCells).toHaveLength(initialCount);

    // Step forward with the board controls and the keyboard.
    fireEvent.click(screen.getByLabelText("Next move (→)"));
    const moves = within(replay).getAllByRole("button").filter((b) => b.getAttribute("aria-current") === "step");
    expect(moves).toHaveLength(1);
    expect(moves[0]).not.toHaveTextContent("Start");
    fireEvent.keyDown(window, { key: "ArrowDown" });
    const last = within(replay).getAllByRole("button");
    expect(last[last.length - 1]).toHaveAttribute("aria-current", "step");

    // Retry restarts the drill.
    fireEvent.click(screen.getByRole("button", { name: /Retry/ }));
    expect(screen.queryByLabelText("Solution replay")).not.toBeInTheDocument();
  });
});

describe("robustness against untrusted input", () => {
  it("does not crash on malformed URL escapes", async () => {
    const { parseHash } = await import("../hooks/useHashRoute");
    expect(parseHash("#/lesson/%E0%A4%A")).toEqual({ name: "lesson", id: "%E0%A4%A", mode: "study" });
    expect(parseHash("#/search?q=%")).toEqual({ name: "search", q: "%" });
  });

  it("recovers from corrupted localStorage", async () => {
    const { sanitizeProgress } = await import("../hooks/useProgress");
    const { sanitizeSettings } = await import("../hooks/useSettings");
    expect(sanitizeProgress({ bookmarks: "x", lastVisited: [1, "a"], drills: null, studied: [] })).toEqual({
      drills: {},
      studied: {},
      bookmarks: [],
      lastVisited: ["a"],
    });
    expect(sanitizeProgress(null).bookmarks).toEqual([]);
    expect(sanitizeSettings({ boardTheme: "evil\" onload", sound: "yes" })).toMatchObject({ boardTheme: "slate", sound: false });

    localStorage.setItem("chess-playbook:progress", JSON.stringify({ bookmarks: "x", drills: null }));
    localStorage.setItem("chess-playbook:settings", "not json");
    const { HomePage } = await import("../pages/HomePage");
    expect(() => wrap(<HomePage />)).not.toThrow();
  });
});
