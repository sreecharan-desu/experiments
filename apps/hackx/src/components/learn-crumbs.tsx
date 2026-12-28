import Link from "next/link";

export function LearnCrumbs({
  items,
}: {
  items: { href?: string; label: string }[];
}) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-[13px] text-secondary">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className={`flex min-w-0 items-center gap-1.5 ${last ? "flex-1" : "shrink-0"}`}>
              {index > 0 ? <span className="shrink-0 text-primary/25">/</span> : null}
              {item.href && !last ? (
                <Link href={item.href} className="shrink-0 hover:text-primary">
                  {item.label}
                </Link>
              ) : (
                <span className="min-w-0 truncate text-primary">{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
