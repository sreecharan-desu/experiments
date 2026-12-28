export function WhatsAppCta({ href, compact = false }: { href: string; compact?: boolean }) {
  const className = compact
    ? "inline-flex h-9 items-center rounded-full px-3.5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)] hover:bg-primary/[0.04]"
    : "inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-primary shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.16)] hover:bg-primary/[0.04]";
  return (
    <a href={href} target="_blank" rel="noreferrer" className={className}>
      Join WhatsApp
    </a>
  );
}
