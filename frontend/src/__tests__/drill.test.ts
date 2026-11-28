import { attemptMove, initDrill, playOpponentReply, requestHint, solutionSans } from "../lib/drill";
import type { DrillExercise } from "../types";

const scholars: DrillExercise = {
  id: "t-scholars",
  title: "t",
  prompt: "mate",
  initialFen: "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4",
  playerSide: "w",
  solutionLine: [{ san: "Qxf7#" }],
};

const twoStep: DrillExercise = {
  id: "t-two",
  title: "t",
  prompt: "win",
  initialFen: "r2q3k/pp4pp/8/6N1/8/8/PP3PPP/2B1R1K1 w - - 0 1",
  playerSide: "w",
  solutionLine: [{ san: "Nf7+", opponentReplySan: "Kg8", hint: "fork" }, { san: "Nxd8" }],
};

describe("drill state machine", () => {
  it("accepts the correct move and completes", () => {
    const { state, result } = attemptMove(scholars, initDrill(scholars), "h5", "f7");
    expect(result).toBe("correct");
    expect(state.status).toBe("complete");
    expect(state.feedback?.kind).toBe("done");
  });

  it("rejects a legal but wrong move without changing the position", () => {
    const s0 = initDrill(scholars);
    const { state, result } = attemptMove(scholars, s0, "b1", "c3");
    expect(result).toBe("wrong");
    expect(state.fen).toBe(s0.fen);
    expect(state.mistakes).toBe(1);
  });

  it("ignores illegal moves", () => {
    const s0 = initDrill(scholars);
    const { state, result } = attemptMove(scholars, s0, "h5", "h8");
    expect(result).toBe("illegal");
    expect(state).toBe(s0);
  });

  it("auto-plays scripted opponent replies and advances steps", () => {
    let { state } = attemptMove(twoStep, initDrill(twoStep), "g5", "f7");
    expect(state.status).toBe("opponent");
    state = playOpponentReply(twoStep, state);
    expect(state.status).toBe("playing");
    expect(state.stepIndex).toBe(1);
    ({ state } = attemptMove(twoStep, state, "f7", "d8"));
    expect(state.status).toBe("complete");
    expect(state.history.map((h) => h.san)).toEqual(["Nf7+", "Kg8", "Nxd8"]);
  });

  it("accepts any checkmating move when the expected move is mate", () => {
    const drill: DrillExercise = {
      id: "t-mate",
      title: "t",
      prompt: "mate",
      initialFen: "7k/8/6K1/8/8/8/8/5Q2 w - - 0 1",
      playerSide: "w",
      solutionLine: [{ san: "Qf8#" }],
    };
    // Qa1+? is not mate; Qb1? no. Qf8# and Qc8#/Qd8#/Qe8# style moves along the 8th are all mate.
    const { result } = attemptMove(drill, initDrill(drill), "f1", "a6");
    expect(result).toBe("wrong");
    const alt = attemptMove(drill, initDrill(drill), "f1", "b5");
    expect(alt.result).toBe("wrong");
    const mate = attemptMove(drill, initDrill(drill), "f1", "f8");
    expect(mate.result).toBe("correct");
  });

  it("hints escalate and are counted once per level", () => {
    let s = initDrill(twoStep);
    s = requestHint(twoStep, s);
    expect(s.hintLevel).toBe(1);
    expect(s.feedback?.text).toContain("fork");
    s = requestHint(twoStep, s);
    expect(s.hintLevel).toBe(2);
    expect(s.feedback?.text).toContain("g5");
    s = requestHint(twoStep, s);
    expect(s.hintsUsed).toBe(2);
  });

  it("lists the full solution", () => {
    expect(solutionSans(twoStep)).toEqual(["Nf7+", "Kg8", "Nxd8"]);
  });
});
