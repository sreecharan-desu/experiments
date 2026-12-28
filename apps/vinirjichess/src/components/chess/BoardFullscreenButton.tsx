"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export function BoardFullscreenButton({
  active,
  onToggle,
  supported = true,
  icon = false,
  className,
}: {
  active: boolean;
  onToggle: () => void;
  supported?: boolean;
  icon?: boolean;
  className?: string;
}) {
  if (!supported) return null;
  return (
    <Button
      type="button"
      variant={active ? "primary" : "outline"}
      size={icon ? "icon" : "sm"}
      className={cn("shrink-0", icon && "h-8 w-8 min-h-8 min-w-8 p-0", className)}
      onClick={() => void onToggle()}
      title={active ? "Exit full screen (f)" : "Full screen (f)"}
      aria-label={active ? "Exit full screen" : "Full screen"}
    >
      {active ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
      {icon ? null : <span className="hidden sm:inline">{active ? "Exit" : "Full screen"}</span>}
    </Button>
  );
}
