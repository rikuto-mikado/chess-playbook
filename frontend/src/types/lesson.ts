import type { BoardArrow, MoveAnnotation, Side, SquareHighlight } from "./chess";

export type Difficulty = "beginner" | "intermediate" | "advanced" | "master";
export type CategoryType = "opening" | "tactics" | "endgame";

export interface MoveNode {
  id: string;
  san: string;
  /** Resulting FEN after this move (verified in tests). */
  fen: string;
  comment?: string;
  annotation?: MoveAnnotation;
  arrows?: BoardArrow[];
  highlights?: SquareHighlight[];
  /** Alternative lines branching from this move (alternatives TO this move). */
  variations?: MoveNode[];
  /** Mainline continuation. */
  next?: MoveNode;
}

export interface DrillStep {
  san: string;
  /**
   * Other moves accepted as equally correct (engine-verified). Optional extension of the
   * CLAUDE.md schema. Only allowed on the final step of a drill (validated in tests).
   */
  alternatives?: string[];
  /** Auto-played opponent response after the correct move. */
  opponentReplySan?: string;
  hint?: string;
  explanation?: string;
}

export interface DrillExercise {
  id: string;
  title: string;
  prompt: string;
  initialFen: string;
  playerSide: Side;
  solutionLine: DrillStep[];
  arrowsOnHint?: BoardArrow[];
}

export interface PlaybookLesson {
  id: string;
  category: CategoryType;
  subCategory: string;
  title: string;
  ecoCode?: string;
  difficulty: Difficulty;
  perspective: Side;
  summary: string;
  keyIdeas: string[];
  commonMistakes?: string[];
  initialFen: string;
  /** Introductory arrows/highlights for the starting position. */
  initialArrows?: BoardArrow[];
  initialHighlights?: SquareHighlight[];
  initialComment?: string;
  mainLine: MoveNode[];
  drills: DrillExercise[];
  relatedIds?: string[];
  tags: string[];
}

export interface SubCategoryInfo {
  id: string;
  category: CategoryType;
  title: string;
  description: string;
}

export interface GlossaryEntry {
  term: string;
  definition: string;
}
