"use client";

import { useEffect, useMemo, useState } from "react";
import { GAMES_PAGE_SIZE } from "@/lib/pagination";

export const PROFILE_PAGE_SIZE = GAMES_PAGE_SIZE;

export function usePager<T>(items: T[], pageSize = PROFILE_PAGE_SIZE, resetKey?: string) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  return useMemo(() => {
    const start = (page - 1) * pageSize;
    return {
      page,
      setPage,
      pageCount,
      pageSize,
      total: items.length,
      slice: items.slice(start, start + pageSize),
      from: items.length === 0 ? 0 : start + 1,
      to: Math.min(start + pageSize, items.length),
    };
  }, [items, page, pageCount, pageSize]);
}
