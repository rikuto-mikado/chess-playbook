import { useCallback, useEffect, useMemo, useState } from "react";
import type { BoardArrow, PlaybookLesson, SquareHighlight } from "../types";
import { normalizeSan, tryMove } from "../lib/chess";
import {
  childrenOf,
  fenAt,
  indexLesson,
  lastMoveSquares,
  lineEnd,
  nextId,
  prevId,
  type TreeIndex,
} from "../lib/moveTree";

export interface ExploreMove {
  san: string;
  fen: string;
  from: string;
  to: string;
}

export interface StudyState {
  index: TreeIndex;
  currentId: string | null;
  explore: ExploreMove[];
  fen: string;
  lastMove: { from: string; to: string } | null;
  arrows: BoardArrow[];
  highlights: SquareHighlight[];
  atStart: boolean;
  atEnd: boolean;
  showHint: boolean;
  hintArrows: BoardArrow[];
  /** Direction of the last navigation, used to decide whether to animate. */
  forward: boolean;
  goTo: (id: string | null) => void;
  goNext: () => void;
  goPrev: () => void;
  goStart: () => void;
  goEnd: () => void;
  toggleHint: () => void;
  clearExplore: () => void;
  /** Play a move on the board: follows the tree if it matches, otherwise explores. */
  playMove: (from: string, to: string, promotion?: string) => "tree" | "explore" | "illegal";
}

export function useStudy(lesson: PlaybookLesson, onReachEnd?: () => void): StudyState {
  const index = useMemo(() => indexLesson(lesson), [lesson]);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [explore, setExplore] = useState<ExploreMove[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [forward, setForward] = useState(true);

  useEffect(() => {
    setCurrentId(null);
    setExplore([]);
    setShowHint(false);
  }, [lesson.id]);

  const treeFen = fenAt(index, currentId);
  const fen = explore.length ? explore[explore.length - 1].fen : treeFen;
  const node = currentId ? index.nodes.get(currentId)?.node : undefined;

  const goTo = useCallback((id: string | null) => {
    setExplore([]);
    setShowHint(false);
    setForward(true);
    setCurrentId(id);
  }, []);

  const goNext = useCallback(() => {
    if (explore.length) return;
    const n = nextId(index, currentId);
    if (n) {
      setForward(true);
      setShowHint(false);
      setCurrentId(n);
    }
  }, [index, currentId, explore.length]);

  const goPrev = useCallback(() => {
    setShowHint(false);
    setForward(false);
    if (explore.length) {
      setExplore((e) => e.slice(0, -1));
      return;
    }
    setCurrentId(prevId(index, currentId));
  }, [index, currentId, explore.length]);

  const goStart = useCallback(() => {
    setExplore([]);
    setShowHint(false);
    setForward(false);
    setCurrentId(null);
  }, []);

  const goEnd = useCallback(() => {
    setExplore([]);
    setShowHint(false);
    setForward(true);
    setCurrentId(lineEnd(index, currentId));
  }, [index, currentId]);

  const playMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      const played = tryMove(fen, from, to, promotion);
      if (!played) return "illegal" as const;
      setShowHint(false);
      setForward(true);
      if (!explore.length) {
        const match = childrenOf(index, currentId).find(
          (cid) => normalizeSan(index.nodes.get(cid)!.node.san) === normalizeSan(played.san),
        );
        if (match) {
          setCurrentId(match);
          return "tree" as const;
        }
      }
      setExplore((e) => [...e, { san: played.san, fen: played.fen, from: played.from, to: played.to }]);
      return "explore" as const;
    },
    [fen, explore.length, index, currentId],
  );

  const atEnd = !explore.length && nextId(index, currentId) === null;
  useEffect(() => {
    if (atEnd && currentId && index.mainLineIds.includes(currentId)) onReachEnd?.();
  }, [atEnd, currentId, index, onReachEnd]);

  const hintArrows = useMemo<BoardArrow[]>(() => {
    if (explore.length) return [];
    const n = nextId(index, currentId);
    if (!n) return [];
    const sq = lastMoveSquares(index, n);
    return sq ? [{ from: sq.from, to: sq.to, color: "blue" }] : [];
  }, [index, currentId, explore.length]);

  const lastMove = explore.length
    ? { from: explore[explore.length - 1].from, to: explore[explore.length - 1].to }
    : lastMoveSquares(index, currentId);

  const baseArrows = explore.length ? [] : currentId ? node?.arrows ?? [] : lesson.initialArrows ?? [];
  const highlights = explore.length ? [] : currentId ? node?.highlights ?? [] : lesson.initialHighlights ?? [];

  return {
    index,
    currentId,
    explore,
    fen,
    lastMove,
    arrows: showHint ? [...baseArrows, ...hintArrows] : baseArrows,
    highlights,
    atStart: currentId === null && explore.length === 0,
    atEnd,
    showHint,
    hintArrows,
    forward,
    goTo,
    goNext,
    goPrev,
    goStart,
    goEnd,
    toggleHint: () => setShowHint((s) => !s),
    clearExplore: () => setExplore([]),
    playMove,
  };
}
