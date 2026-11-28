import type { PlaybookLesson } from "../../types";
import { principlesAndTraps } from "./principlesAndTraps";
import { whiteRepertoire } from "./white";
import { blackRepertoire } from "./black";

export const OPENING_LESSONS: PlaybookLesson[] = [...principlesAndTraps, ...whiteRepertoire, ...blackRepertoire];
