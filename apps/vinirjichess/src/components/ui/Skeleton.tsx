import { cn } from "../../lib/cn";
import { VinirjiMark } from "../BrandMark";

export function Skeleton({
  className,
  mark = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { mark?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn("relative overflow-hidden animate-pulse rounded-control bg-ink/10", className)}
      {...props}
    >
      {mark ? (
        <VinirjiMark
          tone="watermark"
          className="pointer-events-none absolute top-1/2 left-1/2 h-[46%] max-h-28 w-[46%] max-w-28 -translate-x-1/2 -translate-y-1/2 text-ink opacity-[0.16]"
        />
      ) : null}
    </div>
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton key={i} className={cn("h-3.5", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-card border border-ink/10 bg-surface p-5", className)}>
      <VinirjiMark
        tone="watermark"
        className="pointer-events-none absolute top-1/2 right-4 h-16 w-16 -translate-y-1/2 text-ink opacity-[0.1]"
      />
      <Skeleton className="mb-3 h-3 w-24" />
      <Skeleton className="mb-4 h-8 w-32" />
      <SkeletonText lines={2} />
    </div>
  );
}

/** Table-shaped placeholder rows for list loading states. */
export function SkeletonRows({
  rows = 6,
  cols = 4,
  className,
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)} aria-busy aria-label="Loading">
      <div className="hidden gap-3 border-b border-ink/10 pb-2 sm:grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <Skeleton key={i} className="h-3 w-16" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div
          key={row}
          className="flex items-center gap-3 rounded-control border border-ink/5 bg-surface/60 px-3 py-2.5 sm:grid sm:border-0 sm:bg-transparent sm:px-0"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:contents">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5 sm:contents">
              <Skeleton className="h-3.5 w-28 sm:w-full" />
              <Skeleton className="h-3 w-20 sm:hidden" />
            </div>
          </div>
          {Array.from({ length: cols - 1 }).map((_, col) => (
            <Skeleton
              key={col}
              className={cn("hidden h-3.5 sm:block", col === cols - 2 ? "w-14 justify-self-end" : "w-full")}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
