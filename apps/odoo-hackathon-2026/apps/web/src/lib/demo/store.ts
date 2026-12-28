import { createSeedStore } from "./seed";
import type { DemoStore, DemoUser } from "./types";

const STORE_KEY = "transitops_demo_store";

let memory: DemoStore | null = null;

export function loadStore(): DemoStore {
  if (memory) return memory;
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    if (raw) {
      memory = JSON.parse(raw) as DemoStore;
      return memory;
    }
  } catch {
    /* start from seed */
  }
  memory = createSeedStore();
  persistStore();
  return memory;
}

export function persistStore(): void {
  if (!memory) return;
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(memory));
  } catch {
    /* ignore quota errors in private mode */
  }
}

export function resetStore(): DemoStore {
  memory = createSeedStore();
  persistStore();
  return memory;
}

export function nextId(store: DemoStore, key: string): number {
  const id = store.nextId[key] ?? 1;
  store.nextId[key] = id + 1;
  return id;
}

export function publicUser(user: DemoUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    driver_id: user.driver_id,
  };
}

export function paginate<T>(items: T[], limit: number, offset: number) {
  const safeLimit = Math.min(Math.max(limit, 1), 100);
  const safeOffset = Math.max(offset, 0);
  return {
    items: items.slice(safeOffset, safeOffset + safeLimit),
    total: items.length,
    limit: safeLimit,
    offset: safeOffset,
  };
}
