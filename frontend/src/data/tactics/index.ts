import type { PlaybookLesson } from "../../types";
import { attackingTactics } from "./attacking";
import { breakingDefenseTactics } from "./breakingDefense";
import { coordinationTactics } from "./coordination";
import { defensiveTactics } from "./defensive";
import { checkmatePatterns } from "./checkmatePatterns";

export const TACTIC_LESSONS: PlaybookLesson[] = [
  ...attackingTactics,
  ...breakingDefenseTactics,
  ...coordinationTactics,
  ...defensiveTactics,
  ...checkmatePatterns,
];
