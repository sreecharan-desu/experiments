import { formatINR } from "@/lib/format";

export function Price({
  launch,
  amount,
  percent,
}: {
  launch: number;
  amount: number;
  percent?: number;
}) {
  const discounted = amount < launch;
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-display text-3xl tracking-tight text-primary">{formatINR(amount)}</span>
      {discounted ? (
        <>
          <span className="text-sm text-secondary line-through">{formatINR(launch)}</span>
          {percent ? (
            <span className="rounded-full px-2 py-0.5 text-[11px] font-medium text-accent shadow-[inset_0_0_0_1px_hsl(var(--accent)/0.35)]">
              {percent}% off
            </span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
