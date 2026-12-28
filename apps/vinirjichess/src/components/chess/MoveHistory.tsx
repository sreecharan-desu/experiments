"use client";

import { useEffect, useRef } from "react";
import { cn } from "../../lib/cn";
import { unlockAudio } from "@/lib/moveSound";

interface MoveHistoryProps {
  moves: string[];
  currentIndex?: number;
  onGoTo?: (index: number) => void;
  className?: string;
}

export default function MoveHistory({
  moves,
  currentIndex,
  onGoTo,
  className,
}: MoveHistoryProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [currentIndex, moves.length]);

  useEffect(() => {
    if (currentIndex === undefined && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [moves.length, currentIndex]);

  const rows = [];
  for (let i = 0; i < moves.length; i += 2) {
    rows.push({ number: i / 2 + 1, white: moves[i], black: moves[i + 1], whiteIdx: i });
  }

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-1.5">
        {rows.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted">
            Moves will appear here as you play.
          </p>
        ) : (
          <ol className="space-y-0.5">
            {rows.map(({ number, white, black, whiteIdx }) => (
              <li key={number} className="flex items-center gap-1 font-mono text-sm">
                <span className="w-7 shrink-0 text-right text-xs tabular text-faint">
                  {number}.
                </span>
                {[
                  { san: white, index: whiteIdx },
                  { san: black, index: whiteIdx + 1 },
                ].map(({ san, index }) =>
                  san ? (
                    <button
                      key={index}
                      ref={currentIndex === index ? activeRef : undefined}
                      type="button"
                      onClick={() => {
                        unlockAudio();
                        onGoTo?.(index);
                      }}
                      aria-current={currentIndex === index ? "true" : undefined}
                      className={cn(
                        "flex-1 rounded px-2 py-1 text-left transition-colors hover:bg-brand-tint",
                        currentIndex === index && "bg-ink font-bold text-brand hover:bg-ink",
                      )}
                    >
                      {san}
                    </button>
                  ) : (
                    <span key={index} className="flex-1" />
                  ),
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
