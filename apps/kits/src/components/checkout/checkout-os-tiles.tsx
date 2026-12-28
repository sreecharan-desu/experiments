import {
  Briefcase,
  Box,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OS_TILES = [
  { name: "Freelance OS", icon: Briefcase },
  { name: "Product OS", icon: Box },
  { name: "X Growth OS", icon: TrendingUp },
  { name: "AI OS", icon: Sparkles },
] as const;

export function CheckoutOsList({ className }: { className?: string }) {
  return (
    <ul className={cn("checkout-os-list", className)}>
      {OS_TILES.map((tile) => (
        <li key={tile.name} className="checkout-os-pill">
          <tile.icon className="h-3.5 w-3.5" strokeWidth={1.75} />
          {tile.name}
        </li>
      ))}
    </ul>
  );
}

export function CheckoutLaunchMeter({
  spotsLeft,
  spotsTotal,
  className,
}: {
  spotsLeft: number;
  spotsTotal: number;
  className?: string;
}) {
  const sold = spotsTotal - spotsLeft;
  const pct = Math.min(100, Math.round((sold / spotsTotal) * 100));

  return (
    <div className={cn("checkout-launch", className)}>
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <span className="font-medium text-muted">Launch pricing</span>
        <span className="tabular-nums text-muted-2">
          <span className="font-semibold text-ink">{spotsLeft}</span> of{" "}
          {spotsTotal} left
        </span>
      </div>
      <div className="checkout-launch-bar">
        <div className="checkout-launch-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
