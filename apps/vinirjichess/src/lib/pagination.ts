/** Shared list paging for admin, profiles, and team tables. */

export const ADMIN_USERS_PAGE_SIZE = 20;
export const GAMES_PAGE_SIZE = 8;
export const GAMES_FETCH_CAP = 200;
export const TEAM_TABLE_PAGE_SIZE = 20;

export type PageMeta = {
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
  page: number;
  pageCount: number;
};

export function parsePageParams(
  searchParams: URLSearchParams,
  defaults: { limit: number; maxLimit?: number },
) {
  const maxLimit = defaults.maxLimit ?? defaults.limit * 10;
  const rawLimit = Number.parseInt(searchParams.get("limit") || String(defaults.limit), 10);
  const rawOffset = Number.parseInt(searchParams.get("offset") || "0", 10);
  const rawPage = Number.parseInt(searchParams.get("page") || "", 10);

  const limit = Number.isFinite(rawLimit)
    ? Math.min(maxLimit, Math.max(1, rawLimit))
    : defaults.limit;

  let offset = Number.isFinite(rawOffset) ? Math.max(0, rawOffset) : 0;
  if (Number.isFinite(rawPage) && rawPage >= 1) {
    offset = (rawPage - 1) * limit;
  }

  return { limit, offset };
}

export function pageMeta(total: number, limit: number, offset: number): PageMeta {
  const pageCount = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(pageCount, Math.floor(offset / limit) + 1);
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);
  return {
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
    page,
    pageCount,
  };
}

export function slicePage<T>(items: T[], limit: number, offset: number) {
  return items.slice(offset, offset + limit);
}
