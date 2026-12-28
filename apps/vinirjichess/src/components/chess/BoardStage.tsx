import { cn } from "@/lib/cn";

/**
 * Fills leftover viewport with a board that keeps square cells.
 * Parent must be a flex column (or grid cell) with a bounded height so
 * container queries can size the board. Aspect comes from
 * `--abc-board-aspect` (defaults to 1 / 1).
 * Put the eval strip in `leading` — it sits beside the board and never
 * changes the board’s size when the best-move chip updates.
 * Put progress bars in `footer` so they match the board width in fullscreen.
 */
export function BoardStage({
  children,
  className,
  fillClassName,
  fillStyle,
  leading,
  footer,
}: {
  children: React.ReactNode;
  className?: string;
  fillClassName?: string;
  fillStyle?: React.CSSProperties;
  leading?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 min-w-0 w-full flex-1 items-center justify-center overflow-hidden [container-type:size]",
        className,
      )}
    >
      {leading ? (
        <div className="flex h-[min(calc(100cqw-2.75rem),100cqh)] max-h-full items-stretch gap-1">
          {leading}
          <div
            className={cn("relative h-full", fillClassName)}
            style={{
              ...fillStyle,
              aspectRatio: "var(--abc-board-aspect, 1 / 1)",
            }}
          >
            {children}
          </div>
        </div>
      ) : (
        <div className="abc-board-stack flex min-h-0 min-w-0 flex-col items-center justify-center">
          <div className={cn("abc-board-fill relative", fillClassName)} style={fillStyle}>
            {children}
          </div>
          {footer ? <div className="abc-board-footer shrink-0">{footer}</div> : null}
        </div>
      )}
    </div>
  );
}
