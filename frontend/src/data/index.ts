import type { PlaybookLesson } from "../types";
import { OPENING_LESSONS } from "./openings";
import { TACTIC_LESSONS } from "./tactics";
import { ENDGAME_LESSONS } from "./endgames";

export const ALL_LESSONS: PlaybookLesson[] = [...OPENING_LESSONS, ...TACTIC_LESSONS, ...ENDGAME_LESSONS];
