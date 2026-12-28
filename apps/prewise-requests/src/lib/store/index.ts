import { MemoryStore } from "./memory";
import { PostgresStore } from "./postgres";
import type { RequestStore } from "./types";

const globalForStore = globalThis as unknown as { __requestStore?: RequestStore };

/**
 * Postgres when DATABASE_URL is set, otherwise in-memory. Kept on
 * globalThis so dev hot reloads don't wipe the in-memory data.
 */
export function getStore(): RequestStore {
  globalForStore.__requestStore ??= process.env.DATABASE_URL
    ? new PostgresStore(process.env.DATABASE_URL)
    : new MemoryStore();
  return globalForStore.__requestStore;
}

export function storageKind(): "postgres" | "memory" {
  return process.env.DATABASE_URL ? "postgres" : "memory";
}

export type { RequestStore } from "./types";
