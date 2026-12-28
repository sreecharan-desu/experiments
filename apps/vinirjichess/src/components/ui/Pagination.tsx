"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";
import { cn } from "../../lib/cn";

function pageWindow(page: number, pageCount: number) {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const pages = new Set([1, pageCount, page - 1, page, page + 1]);
  return [...pages].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
}

export function Pagination({
  page,
  pageCount,
  total,
  from,
  to,
  onPageChange,
  className,
}: {
  page: number;
  pageCount: number;
  total: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  if (total === 0) return null;

  const pages = pageWindow(page, pageCount);

  return (
    <nav
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-3",
        className,
      )}
      aria-label="Pagination"
    >
      <p className="text-xs text-muted">
        Showing <span className="font-medium text-ink">{from}–{to}</span> of {total}
      </p>
      {pageCount > 1 ? (
        <div className="flex items-center gap-1">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </Button>
          {pages.map((n, i) => {
            const prev = pages[i - 1];
            return (
              <span key={n} className="contents">
                {prev && n - prev > 1 ? (
                  <span className="px-1 text-xs text-faint" aria-hidden>
                    …
                  </span>
                ) : null}
                <Button
                  type="button"
                  size="icon"
                  variant={n === page ? "primary" : "ghost"}
                  aria-label={`Page ${n}`}
                  aria-current={n === page ? "page" : undefined}
                  onClick={() => onPageChange(n)}
                >
                  {n}
                </Button>
              </span>
            );
          })}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Next page"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Button>
        </div>
      ) : null}
    </nav>
  );
}
