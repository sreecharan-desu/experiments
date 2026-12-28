"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";
import { unlockAudio } from "@/lib/moveSound";
import type { MoveNode } from "@/lib/analysis/moveTree";

interface MoveTreeListProps {
  /** Root level of the variation tree (first = main line). */
  root: MoveNode[];
  /** Child-index path of the current position. Empty = starting position. */
  path: number[];
  onGoTo: (path: number[]) => void;
  className?: string;
}

/**
 * Renders a variation tree as numbered move pairs. A line is the chain of
 * first children from its opening move; further children nest below the
 * move they branch from as indented variations. Clicking a move jumps the
 * cursor to that node's path.
 */
export default function MoveTreeList({ root, path, onGoTo, className }: MoveTreeListProps) {
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [path]);

  if (root.length === 0) {
    return (
      <p className="px-2 py-6 text-center text-xs text-muted">
        Play a legal move for either side.
      </p>
    );
  }

  return (
    <div className={cn("min-h-0 overflow-y-auto p-1.5", className)}>
      <div className="space-y-1">
        {root.map((node, i) => (
          <Line key={i} first={node} firstPath={[i]} cursorPath={path} onGoTo={onGoTo} activeRef={activeRef} />
        ))}
      </div>
    </div>
  );
}

interface LineProps {
  /** Opening move of the line. */
  first: MoveNode;
  /** Path of the opening move. */
  firstPath: number[];
  cursorPath: number[];
  onGoTo: (path: number[]) => void;
  activeRef: React.RefObject<HTMLButtonElement | null>;
}

function Line({ first, firstPath, cursorPath, onGoTo, activeRef }: LineProps) {
  // The line is the first-child chain from the opening move.
  const chain: Array<{ node: MoveNode; path: number[] }> = [];
  let node: MoveNode | undefined = first;
  let nodePath = firstPath;
  while (node) {
    chain.push({ node, path: nodePath });
    node = node.children[0];
    nodePath = [...nodePath, 0];
  }

  // Group the chain into numbered rows of (white, black).
  const rows: Array<{
    number: number;
    slots: Array<{ node: MoveNode; path: number[] } | null>;
  }> = [];
  let i = 0;
  while (i < chain.length) {
    const entry = chain[i]!;
    if (entry.node.color === "w") {
      const slots: Array<{ node: MoveNode; path: number[] } | null> = [entry];
      i += 1;
      const black = chain[i];
      if (black && black.node.color === "b") {
        slots.push(black);
        i += 1;
      } else {
        slots.push(null);
      }
      rows.push({ number: entry.node.moveNumber, slots });
    } else {
      rows.push({
        number: entry.node.moveNumber,
        slots: [null, entry],
      });
      i += 1;
    }
  }

  return (
    <div className="space-y-0.5">
      {rows.map((row, rowKey) => (
        <div key={rowKey}>
          <div className="flex items-center gap-1 font-mono text-sm">
            <span className="w-7 shrink-0 text-right text-xs tabular text-faint">
              {row.slots[0] ? `${row.number}.` : `${row.number}…`}
            </span>
            {row.slots.map((slot, slotIdx) =>
              slot ? (
                <MoveButton
                  key={slotIdx}
                  node={slot.node}
                  path={slot.path}
                  cursorPath={cursorPath}
                  onGoTo={onGoTo}
                  activeRef={activeRef}
                  className="flex-1"
                />
              ) : (
                <span key={slotIdx} className="flex-1" />
              ),
            )}
          </div>
          {row.slots.map((slot, slotIdx) => {
            if (!slot) return null;
            const variations = slot.node.children.slice(1);
            if (variations.length === 0) return null;
            return (
              <div
                key={`v-${slotIdx}`}
                className="mt-0.5 ml-5 space-y-0.5 border-l border-brand/30 pl-2"
              >
                {variations.map((variation, vIdx) => (
                  <Line
                    key={vIdx}
                    first={variation}
                    firstPath={[...slot.path, vIdx + 1]}
                    cursorPath={cursorPath}
                    onGoTo={onGoTo}
                    activeRef={activeRef}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

interface MoveButtonProps {
  node: MoveNode;
  path: number[];
  cursorPath: number[];
  onGoTo: (path: number[]) => void;
  activeRef: React.RefObject<HTMLButtonElement | null>;
  className?: string;
}

function MoveButton({ node, path, cursorPath, onGoTo, activeRef, className }: MoveButtonProps) {
  const active = samePath(path, cursorPath);
  return (
    <button
      type="button"
      ref={active ? activeRef : undefined}
      onClick={() => {
        unlockAudio();
        onGoTo(path);
      }}
      aria-current={active ? "true" : undefined}
      className={cn(
        "rounded px-2 py-0.5 text-left transition-colors hover:bg-brand-tint",
        active && "bg-ink font-bold text-brand hover:bg-ink",
        className,
      )}
    >
      {node.san}
    </button>
  );
}

function samePath(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}
