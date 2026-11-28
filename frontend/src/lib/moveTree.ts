/**
 * Move-tree indexing & navigation, independent of React.
 *
 * Lesson trees use two link styles: `mainLine` is an ordered array, while variation
 * chains are linked with `next`. `indexTree` normalises both into a parent/children
 * graph where children[0] is always the principal continuation.
 */
import type { MoveNode, PlaybookLesson } from "../types";
import { applySan, fullMoveNumber, sideToMove } from "./chess";

export const ROOT = "__root__";

export interface IndexedNode {
  node: MoveNode;
  parent: string; // ROOT for first moves
  children: string[]; // [principal continuation, ...alternatives]
  fenBefore: string;
  moveNumber: number;
  color: "w" | "b";
  /** 0 = lesson main line, 1+ = nested variation depth */
  depth: number;
  /** true if this node starts a variation (it is an alternative, not the principal child) */
  isVariationStart: boolean;
}

export interface TreeIndex {
  initialFen: string;
  rootChildren: string[];
  nodes: Map<string, IndexedNode>;
  mainLineIds: string[];
}

export function indexTree(initialFen: string, mainLine: MoveNode[]): TreeIndex {
  const nodes = new Map<string, IndexedNode>();
  const rootChildren: string[] = [];

  const register = (
    node: MoveNode,
    parent: string,
    fenBefore: string,
    depth: number,
    isVariationStart: boolean,
  ) => {
    if (nodes.has(node.id)) throw new Error(`Duplicate move node id ${node.id}`);
    nodes.set(node.id, {
      node,
      parent,
      children: [],
      fenBefore,
      moveNumber: fullMoveNumber(fenBefore),
      color: sideToMove(fenBefore),
      depth,
      isVariationStart,
    });
    const siblings = parent === ROOT ? rootChildren : nodes.get(parent)!.children;
    siblings.push(node.id);
  };

  /** Walk a sequence (array or chain), registering principal moves and their alternatives. */
  const walk = (seq: MoveNode[], parent: string, fenBefore: string, depth: number, startsVariation: boolean) => {
    let prevId = parent;
    let fen = fenBefore;
    seq.forEach((node, i) => {
      register(node, prevId, fen, depth, startsVariation && i === 0);
      for (const v of node.variations ?? []) {
        walk(chainToArray(v), prevId, fen, depth + 1, true);
      }
      prevId = node.id;
      fen = node.fen;
    });
  };

  walk(mainLine, ROOT, initialFen, 0, false);
  // Mainline nodes may also carry `next` links; arrays take precedence.
  return { initialFen, rootChildren, nodes, mainLineIds: mainLine.map((n) => n.id) };
}

export function chainToArray(head: MoveNode): MoveNode[] {
  const out: MoveNode[] = [];
  let cur: MoveNode | undefined = head;
  while (cur) {
    out.push(cur);
    cur = cur.next;
  }
  return out;
}

export function indexLesson(lesson: PlaybookLesson): TreeIndex {
  return indexTree(lesson.initialFen, lesson.mainLine);
}

/** Path of node ids from the root to `id` (inclusive). */
export function pathTo(index: TreeIndex, id: string | null): string[] {
  const path: string[] = [];
  let cur = id;
  while (cur && cur !== ROOT) {
    path.unshift(cur);
    cur = index.nodes.get(cur)?.parent ?? null;
  }
  return path;
}

export function fenAt(index: TreeIndex, id: string | null): string {
  if (!id) return index.initialFen;
  return index.nodes.get(id)?.node.fen ?? index.initialFen;
}

export function childrenOf(index: TreeIndex, id: string | null): string[] {
  if (!id) return index.rootChildren;
  return index.nodes.get(id)?.children ?? [];
}

export function nextId(index: TreeIndex, id: string | null): string | null {
  return childrenOf(index, id)[0] ?? null;
}

export function prevId(index: TreeIndex, id: string | null): string | null {
  if (!id) return null;
  const p = index.nodes.get(id)?.parent;
  return !p || p === ROOT ? null : p;
}

/** Last node following principal continuations from `id`. */
export function lineEnd(index: TreeIndex, id: string | null): string | null {
  let cur = id;
  for (;;) {
    const n = nextId(index, cur);
    if (!n) return cur;
    cur = n;
  }
}

/** Format a move label like "1. e4", "1... e5" (withNumber forces black numbering). */
export function moveLabel(entry: IndexedNode, withNumber: boolean): string {
  const san = entry.node.san + (entry.node.annotation ?? "");
  if (entry.color === "w") return `${entry.moveNumber}. ${san}`;
  return withNumber ? `${entry.moveNumber}... ${san}` : san;
}

/** Every position (FEN) in the tree, including the start. */
export function allFens(index: TreeIndex): string[] {
  return [index.initialFen, ...[...index.nodes.values()].map((n) => n.node.fen)];
}

export function lastMoveSquares(index: TreeIndex, id: string | null): { from: string; to: string } | null {
  if (!id) return null;
  const entry = index.nodes.get(id);
  if (!entry) return null;
  return moveSquares(entry.fenBefore, entry.node.san);
}

function moveSquares(fen: string, san: string): { from: string; to: string } | null {
  try {
    const m = applySan(fen, san);
    return { from: m.from, to: m.to };
  } catch {
    return null;
  }
}
