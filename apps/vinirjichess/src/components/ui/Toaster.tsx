"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            "!rounded-card !border !border-ink/10 !bg-surface !shadow-hard !font-sans !text-ink",
          title: "!font-medium !tracking-tight !text-sm",
          description: "!text-muted !text-xs",
          actionButton: "!bg-brand !text-ink !font-bold",
          error: "!border-danger",
          success: "!border-success",
        },
      }}
    />
  );
}

export { toast } from "sonner";
