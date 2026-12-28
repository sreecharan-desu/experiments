"use client";

import { cn } from "@/lib/cn";

export function BoardFrame({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("abc-board-frame", className)}>{children}</div>;
}
