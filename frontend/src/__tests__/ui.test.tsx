import { fireEvent, render, screen } from "@testing-library/react";
import { SettingsProvider } from "../hooks/useSettings";
import { ProgressProvider } from "../hooks/useProgress";
import { ChessBoard } from "../components/board/ChessBoard";
import { LessonPage } from "../pages/LessonPage";
import { CategoryPage } from "../pages/CategoryPage";
import { HomePage } from "../pages/HomePage";
import { START_FEN } from "../lib/chess";
import { ALL_LESSONS } from "../data";
import type { ReactNode } from "react";

function wrap(ui: ReactNode) {
  return render(
    <SettingsProvider>
      <ProgressProvider>{ui}</ProgressProvider>
    </SettingsProvider>,
  );
}

describe("ChessBoard", () => {
  it("renders 64 squares and 32 pieces in the start position", () => {
    wrap(<ChessBoard fen={START_FEN} orientation="w" />);
    expect(screen.getAllByRole("gridcell")).toHaveLength(64);
    expect(screen.getByLabelText("e1 white king")).toBeInTheDocument();
    expect(screen.getByLabelText("e8 black king")).toBeInTheDocument();
  });

  it("orients the board for black", () => {
    wrap(<ChessBoard fen={START_FEN} orientation="b" />);
    const cells = screen.getAllByRole("gridcell");
    expect(cells[0]).toHaveAttribute("data-square", "h1");
    expect(cells[63]).toHaveAttribute("data-square", "a8");
  });

  it("is touch-action none when interactive", () => {
    wrap(<ChessBoard fen={START_FEN} orientation="w" movable="w" onMove={() => {}} />);
    expect(screen.getByRole("grid")).toHaveStyle({ touchAction: "none" });
  });
});

describe("pages", () => {
  it("home renders the three pillars", () => {
    wrap(<HomePage />);
    expect(screen.getAllByText("Openings").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Tactics").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Endgames").length).toBeGreaterThan(0);
  });

  it("category page filters by query", () => {
    wrap(<CategoryPage category="opening" />);
    fireEvent.change(screen.getByLabelText("Filter Openings"), { target: { value: "C54" } });
    expect(screen.getByText("Italian Game: Giuoco Piano & Pianissimo")).toBeInTheDocument();
    expect(screen.queryByText("London System")).not.toBeInTheDocument();
  });

  it.each(ALL_LESSONS.slice(0, 200).map((l) => [l.id]))("lesson %s renders in study and drill mode", (id) => {
    const { unmount } = wrap(<LessonPage id={id} mode="study" />);
    expect(screen.getByRole("toolbar", { name: "Board controls" })).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Next move (→)"));
    unmount();
    wrap(<LessonPage id={id} mode="drill" />);
    expect(screen.getByRole("grid")).toBeInTheDocument();
  });

  it("steps through moves with the keyboard and updates commentary", () => {
    wrap(<LessonPage id="fools-mate" mode="study" />);
    expect(screen.getByText("Starting position")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(screen.getAllByText("1. f3?").length).toBe(2); // move chip + commentary heading
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(screen.getAllByText("Checkmate").length).toBeGreaterThan(0);
    fireEvent.keyDown(window, { key: "ArrowUp" });
    expect(screen.getByText("Starting position")).toBeInTheDocument();
  });
});
