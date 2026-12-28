"use client";

import { cn } from "../../lib/cn";
import { formatEval } from "./AnalysisBar";

type EvalPoint = {
  evaluation: number;
  san: string;
  moveNumber: number;
};

export function EvalChart({
  moves,
  ply,
  onSelect,
  compact = false,
}: {
  moves: EvalPoint[];
  ply: number;
  onSelect: (index: number) => void;
  compact?: boolean;
}) {
  const width = 320;
  const height = compact ? 64 : 96;
  const mid = height / 2;

  if (moves.length === 0) {
    return (
      <div
        className={cn(
          "grid place-items-center rounded-control bg-canvas text-sm text-muted",
          compact ? "h-16" : "h-24",
        )}
      >
        Chart appears as scoring finishes.
      </div>
    );
  }

  const points = moves.map((move, index) => {
    const x = (index / Math.max(moves.length - 1, 1)) * width;
    const cp = Math.max(-800, Math.min(800, move.evaluation));
    const y = mid - (cp / 800) * (mid - 6);
    return { x, y, index, move };
  });
  const polyline = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = `0,${mid} ${polyline} ${width},${mid}`;
  const current = ply < 0 ? null : points[Math.min(ply, points.length - 1)];

  return (
    <div className="space-y-1.5">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className={cn(
          "w-full overflow-visible rounded-control bg-canvas",
          compact ? "h-16" : "h-24",
        )}
        role="img"
        aria-label="Evaluation over the game"
      >
        <line x1="0" y1={mid} x2={width} y2={mid} stroke="currentColor" strokeOpacity="0.2" />
        <polygon points={area} fill="currentColor" fillOpacity="0.08" />
        <polyline
          points={polyline}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {current ? (
          <>
            <line
              x1={current.x}
              y1="0"
              x2={current.x}
              y2={height}
              stroke="currentColor"
              strokeOpacity="0.35"
            />
            <circle cx={current.x} cy={current.y} r="4" fill="#e8e148" stroke="#171717" strokeWidth="1.5" />
          </>
        ) : null}
        {points.map((point) => (
          <rect
            key={point.index}
            x={Math.max(0, point.x - width / moves.length / 2)}
            y="0"
            width={Math.max(width / moves.length, 4)}
            height={height}
            fill="transparent"
            className="cursor-pointer"
            onClick={() => onSelect(point.index)}
          >
            <title>{`${point.move.moveNumber}. ${point.move.san} · ${formatEval(point.move.evaluation)}`}</title>
          </rect>
        ))}
      </svg>
      <div className={cn("flex items-center justify-between text-muted", compact ? "text-[10px]" : "text-xs")}>
        <span>Start</span>
        <span className="font-mono tabular text-ink">
          {ply < 0 ? "Start" : formatEval(moves[Math.min(ply, moves.length - 1)]?.evaluation ?? 0)}
        </span>
        <span>Move {Math.ceil(moves.length / 2)}</span>
      </div>
    </div>
  );
}
