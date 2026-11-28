import type { PlaybookLesson } from "../../types";
import { basicCheckmates, pawnEndgames } from "./basicAndPawn";
import { minorPieceEndgames, queenEndgames, rookEndgames } from "./rookMinorQueen";

export const ENDGAME_LESSONS: PlaybookLesson[] = [
  ...basicCheckmates,
  ...pawnEndgames,
  ...rookEndgames,
  ...minorPieceEndgames,
  ...queenEndgames,
];
