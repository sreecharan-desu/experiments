import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/cn";

const card = cva("rounded-card border border-ink/10 bg-surface", {
  variants: {
    elevation: {
      flat: "",
      raised: "shadow-hard-sm",
      lifted: "shadow-hard",
      brand: "border-brand/20 bg-brand-tint/40",
    },
    interactive: {
      true: "transition-colors hover:border-ink/20",
      false: "",
    },
  },
  defaultVariants: { elevation: "flat", interactive: false },
});

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof card> {}

export function Card({ className, elevation, interactive, ...props }: CardProps) {
  return <div className={cn(card({ elevation, interactive }), className)} {...props} />;
}

export function CardHeader({
  className,
  title,
  eyebrow,
  action,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  title?: React.ReactNode;
  eyebrow?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 border-b border-ink/8 px-4 py-3",
        className,
      )}
      {...props}
    >
      <div className="min-w-0">
        {eyebrow ? <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{eyebrow}</p> : null}
        {title ? <h3 className="truncate text-sm font-semibold text-ink">{title}</h3> : null}
      </div>
      {action ? <div className="min-w-0 max-w-full shrink-0">{action}</div> : null}
    </div>
  );
}

export function CardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex items-center gap-2 border-t border-ink/8 px-4 py-3", className)}
      {...props}
    />
  );
}

