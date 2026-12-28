import { Chess, type Square } from "chess.js";

/**
 * A variation tree for the analysis board. The root holds an empty child list;
 * each node is one played move. `children[0]` of any node is the main line;
 * further children are alternatives at the position after that node. Likewise
 * `root[0]` is the first move and `root[1..]` are alternatives to it.
 */
export interface MoveNode {
  /** Standard algebraic notation, e.g. "Nf3". */
  san: string;
  /** Move number this ply belongs to (1-based, from the starting position). */
  moveNumber: number;
  /** "w" or "b" — the side that played this move. */
  color: "w" | "b";
  from: Square;
  to: Square;
  /** Child lines. children[0] is the main line continuation. */
  children: MoveNode[];
}

export interface MoveTree {
  /** FEN of the position before any move. */
  startFen: string;
  root: MoveNode[];
}

export function createMoveTree(startFen: string): MoveTree {
  return { startFen, root: [] };
}

/**
 * Walks a path of child indexes from the root. An empty path is the starting
 * position; the returned node is the one played at the end of the path.
 */
export function nodeAtPath(tree: MoveTree, path: number[]): MoveNode | null {
  let level = tree.root;
  let node: MoveNode | null = null;
  for (const index of path) {
    const next: MoveNode | undefined = level[index];
    if (!next) return null;
    node = next;
    level = next.children;
  }
  return node;
}

/** Every node along a path, root-exclusive. */
export function nodesAlongPath(tree: MoveTree, path: number[]): MoveNode[] {
  const out: MoveNode[] = [];
  let level = tree.root;
  for (const index of path) {
    const next: MoveNode | undefined = level[index];
    if (!next) break;
    out.push(next);
    level = next.children;
  }
  return out;
}

/** The flat SAN list of a path — the linear "line" the cursor is on. */
export function sansAlongPath(tree: MoveTree, path: number[]): string[] {
  return nodesAlongPath(tree, path).map((node) => node.san);
}

/**
 * Replays the moves along a path and returns the chess.js instance at the
 * cursor. If a move fails to replay (should not happen), stops at the last
 * legal position.
 */
export function replayPath(tree: MoveTree, path: number[]): Chess {
  const chess = new Chess();
  try {
    chess.load(tree.startFen);
  } catch {
    chess.reset();
  }
  for (const node of nodesAlongPath(tree, path)) {
    try {
      chess.move(node.san);
    } catch {
      break;
    }
  }
  return chess;
}

/**
 * Finds or creates a child of the node at `path` matching `san`. An existing
 * child is reused (its subtree is kept); a new child is appended last, which
 * makes it a variation rather than replacing the main line. Returns the new
 * tree and the path of the played node.
 */
export function playMoveAtPath(
  tree: MoveTree,
  path: number[],
  move: { san: string; from: Square; to: Square; color: "w" | "b" },
): { tree: MoveTree; path: number[] } {
  const parent = nodeAtPath(tree, path);
  const level = parent ? parent.children : tree.root;
  const existing = level.findIndex((child) => child.san === move.san);
  const insertAt = existing >= 0 ? existing : level.length;
  const moveNumber = Math.floor(path.length / 2) + 1;
  const node: MoveNode = {
    san: move.san,
    moveNumber,
    color: move.color,
    from: move.from,
    to: move.to,
    children: [],
  };
  const nextTree: MoveTree = {
    startFen: tree.startFen,
    root: insertNode(tree.root, path, insertAt, node),
  };
  return { tree: nextTree, path: [...path, insertAt] };
}

function insertNode(
  level: MoveNode[],
  path: number[],
  insertAt: number,
  node: MoveNode,
): MoveNode[] {
  if (path.length === 0) {
    const next = [...level];
    // Reuse the existing node when one matches (keeps its subtree).
    next[insertAt] = level[insertAt] ?? node;
    return next;
  }
  const [head, ...rest] = path;
  const next = [...level];
  const current = next[head]!;
  next[head] = {
    ...current,
    children: insertNode(current.children, rest, insertAt, node),
  };
  return next;
}

/**
 * The last ply index of the line the cursor is on: the path itself extended
 * by the main-line tail that follows it. -1 when the line is empty.
 */
export function lastPlyOfPath(tree: MoveTree, path: number[]): number {
  const level = levelAtPath(tree, path);
  let tail = 0;
  let walk = level;
  while (walk.length > 0) {
    walk = walk[0]!.children;
    tail += 1;
  }
  return path.length + tail - 1;
}

function levelAtPath(tree: MoveTree, path: number[]): MoveNode[] {
  let level = tree.root;
  for (const index of path) {
    const next: MoveNode | undefined = level[index];
    if (!next) return level;
    level = next.children;
  }
  return level;
}

/** True when the tree has any branch besides a single main line. */
export function hasVariations(tree: MoveTree): boolean {
  function walk(level: MoveNode[]): boolean {
    return level.length > 1 || level.some((node) => walk(node.children));
  }
  return walk(tree.root);
}

/**
 * Serialises the tree to a PGN movetext. The first child of every node is the
 * main line; further children become Recursive Annotation Variations
 * `( … )`. `startFen`'s move number and side-to-move are respected so a
 * position loaded mid-game still exports correct numbering.
 */
export function treeToPgn(tree: MoveTree): string {
  const chess = new Chess();
  try {
    chess.load(tree.startFen);
  } catch {
    chess.reset();
  }
  return moveText(tree.root, chess.moveNumber(), chess.turn(), true);
}

function moveText(level: MoveNode[], number: number, side: "w" | "b", atLineStart: boolean): string {
  if (level.length === 0) return "";
  const [first, ...alts] = level;
  const tokens: string[] = [];
  if (side === "w") tokens.push(`${number}.`);
  else if (atLineStart) tokens.push(`${number}...`);
  tokens.push(first.san);
  for (const alt of alts) {
    tokens.push(`( ${moveText([alt], number, side, true)} )`);
  }
  const nextNumber = side === "b" ? number + 1 : number;
  const nextSide = side === "w" ? "b" : "w";
  const continuation = moveText(first.children, nextNumber, nextSide, false);
  if (continuation) tokens.push(continuation);
  return tokens.join(" ");
}
