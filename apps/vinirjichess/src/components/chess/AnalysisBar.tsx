"use client";

import { describeEngineLine } from "@/lib/chessMoves";
import { cn } from "../../lib/cn";

interface AnalysisBarProps {
  evaluation: number | null; // centipawns from white's perspective, null = no eval
  bestMove?: string | null;
  fen?: string | null;
  pv?: string[] | null;
  depth?: number;
  isReady?: boolean;
  isAnalyzing?: boolean;
  error?: string | null;
}

function evalToWhitePercent(cp: number): number {
  const clamped = Math.max(-1000, Math.min(1000, cp));
  return 50 + (clamped / 1000) * 50;
}

export function formatEval(cp: number): string {
  if (Math.abs(cp) > 900) return cp > 0 ? "M" : "-M";
  const pawns = cp / 100;
  return (pawns > 0 ? "+" : "") + pawns.toFixed(1);
}

function engineLine(
  fen?: string | null,
  bestMove?: string | null,
  pv?: string[] | null,
) {
  if (!fen) return null;
  const ucis = pv?.length ? pv : bestMove ? [bestMove] : [];
  if (!ucis.length) return null;
  return describeEngineLine(fen, ucis);
}

export default function AnalysisBar({
  evaluation,
  bestMove,
  fen,
  pv,
  depth,
  isReady,
  isAnalyzing,
  error,
}: AnalysisBarProps) {
  const whitePct = evaluation !== null ? evalToWhitePercent(evaluation) : 50;
  const line = engineLine(fen, bestMove, pv);

  return (
    <div className="w-full space-y-1">
      <div className="relative h-5 w-full overflow-hidden rounded-control border border-ink/10 bg-ink">
        <div
          className="h-full bg-white transition-all duration-500 ease-out"
          style={{ width: `${whitePct}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-bold text-white mix-blend-difference">
          {evaluation !== null ? formatEval(evaluation) : "—"}
        </span>
      </div>

      <div className="hidden h-4 px-1 text-[10px] font-medium text-muted sm:flex sm:items-center sm:justify-between">
        <span>
          {isAnalyzing && (
            <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-green-400" />
          )}
          {error ? error : depth ? `Depth ${depth}` : isReady ? "Engine ready" : "Engine loading..."}
        </span>
        <span className="min-w-[4.5rem] text-right font-mono text-ink">
          Best {line?.san ?? "…"}
        </span>
      </div>
    </div>
  );
}

/** Score + principal variation, Lichess-style, for a sidebar. */
export function EngineLine({
  evaluation,
  fen,
  bestMove,
  pv,
  depth,
  analyzing = false,
  className,
}: {
  evaluation: number | null;
  fen?: string | null;
  bestMove?: string | null;
  pv?: string[] | null;
  depth?: number;
  analyzing?: boolean;
  className?: string;
}) {
  const line = engineLine(fen, bestMove, pv);
  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-brand px-1.5 py-0.5 font-mono text-sm font-bold text-ink">
          {evaluation !== null ? formatEval(evaluation) : "…"}
        </span>
        <span className="text-[11px] text-muted">
          {analyzing ? "Thinking…" : depth ? `Depth ${depth}` : "Engine"}
        </span>
      </div>
      <p
        className={cn(
          "min-h-[2.5rem] text-sm font-medium leading-snug",
          line ? "text-ink" : "text-xs text-muted",
        )}
        title={line?.line}
      >
        {line ? line.line : "Looking for the best move…"}
      </p>
    </div>
  );
}

/** Vertical white/black eval plus the best move, like Lichess. */
export function EvalStrip({
  evaluation,
  bestMove,
  fen,
  pv,
  flipped = false,
  className,
}: {
  evaluation: number | null;
  bestMove?: string | null;
  fen?: string | null;
  pv?: string[] | null;
  flipped?: boolean;
  className?: string;
}) {
  const whitePct = evaluation !== null ? evalToWhitePercent(evaluation) : 50;
  const fill = flipped ? 100 - whitePct : whitePct;
  const line = engineLine(fen, bestMove, pv);
  const label =
    evaluation === null
      ? "Evaluation"
      : line
        ? `${formatEval(evaluation)} · ${line.line}`
        : formatEval(evaluation);

  return (
    <div
      className={cn(
        "flex h-full w-10 shrink-0 flex-col items-center gap-1",
        className,
      )}
    >
      <span
        className="flex h-5 w-full shrink-0 items-center justify-center truncate rounded-md bg-brand px-0.5 text-center text-[10px] font-bold leading-none text-ink sm:text-[11px]"
        title={line ? `Best ${line.line}` : "Best move"}
      >
        {line?.san ?? "…"}
      </span>
      <div
        className="relative min-h-0 w-3.5 flex-1 overflow-hidden rounded-full border border-ink/15 bg-ink sm:w-4"
        title={label}
      >
        <div
          className="absolute inset-x-0 bottom-0 bg-white transition-all duration-500 ease-out"
          style={{ height: `${fill}%` }}
        />
        <span className="absolute inset-0 flex items-center justify-center font-mono text-[8px] font-bold text-white mix-blend-difference [writing-mode:vertical-rl]">
          {evaluation !== null ? formatEval(evaluation) : "—"}
        </span>
      </div>
    </div>
  );
}
