import type { CacheScope } from '../config';
import { createHash } from 'node:crypto';

export function versionKey(prefix: string, scope: CacheScope): string {
  return `${prefix}:version:${scope}`;
}

export function productKey(prefix: string, version: number, id: number): string {
  return `${prefix}:product:v${version}:${id}`;
}

export function categoriesKey(prefix: string, version: number): string {
  return `${prefix}:categories:v${version}`;
}

export interface ListKeyParts {
  version: number;
  categoryId?: number;
  q?: string;
  page: number;
  limit: number;
}

export function listKey(prefix: string, parts: ListKeyParts): string {
  const category = parts.categoryId ?? 'all';
  const query = parts.q ? queryHash(parts.q) : 'all';
  return (
    `${prefix}:list:v${parts.version}:cat:${category}` +
    `:q:${query}:p:${parts.page}:l:${parts.limit}`
  );
}

/** Stable, short hash so arbitrary search text never becomes part of a key. */
export function queryHash(q: string): string {
  const normalized = q.trim().replace(/\s+/g, ' ').toLowerCase();
  return createHash('sha1').update(normalized).digest('hex').slice(0, 16);
}
