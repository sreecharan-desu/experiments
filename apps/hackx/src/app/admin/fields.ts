export const adminCard = "rounded-2xl border border-primary/[0.06] bg-card p-5 sm:p-6";
export const adminInput =
  "mt-1.5 h-11 w-full rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary outline-none placeholder:text-secondary focus-visible:ring-1 focus-visible:ring-primary/30";
export const adminArea =
  "mt-1.5 min-h-24 w-full rounded-lg border border-primary/15 bg-background px-3 py-2.5 text-sm leading-relaxed text-primary outline-none placeholder:text-secondary focus-visible:ring-1 focus-visible:ring-primary/30";
export const adminLabel = "block text-sm font-medium text-primary";
export const adminPrimaryBtn =
  "inline-flex h-9 items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-background transition-colors duration-150 hover:opacity-90 disabled:opacity-60";
export const adminGhostBtn =
  "relative isolate inline-flex h-9 items-center justify-center rounded-full px-4 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] disabled:opacity-60";
export const adminIconBtn =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] transition-colors duration-150 hover:bg-primary/[0.04] disabled:opacity-40";
export const adminQuietBtn =
  "text-sm font-medium text-primary/50 transition-colors duration-150 hover:text-primary";
export const adminSearch =
  "h-11 min-w-0 flex-1 rounded-lg border border-primary/15 bg-background px-3 text-sm text-primary outline-none placeholder:text-secondary focus-visible:ring-1 focus-visible:ring-primary/30";
export const adminTableWrap = "overflow-x-auto rounded-2xl border border-primary/[0.06] bg-card";
export const adminList = "divide-y divide-primary/5 overflow-hidden rounded-2xl border border-primary/[0.06] bg-card";
export const adminTh = "px-4 py-3 text-left text-[13px] font-medium text-secondary";
export const adminTd = "px-4 py-4";
export const adminSegment =
  "inline-flex max-w-full overflow-x-auto rounded-full border border-primary/[0.08] bg-card/80 p-1";
export const adminSegmentTab = (selected: boolean) =>
  `shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors duration-150 ${
    selected ? "bg-primary text-background" : "text-primary/50 hover:text-primary"
  }`;
export const adminFilterChip = (selected: boolean) =>
  `inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[13px] font-medium transition-colors duration-150 ${
    selected
      ? "bg-primary text-background"
      : "text-primary/50 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.22)] hover:text-primary"
  }`;
export const adminStatusChip =
  "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-medium tracking-wide text-primary/70 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.18)]";
