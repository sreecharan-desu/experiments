/** Tiny in-process TTL map. Fine on one Vercel instance / one Node process. */

type Entry<T> = { value: T; exp: number };

export function createTtlCache<T>(ttlMs: number) {
  const map = new Map<string, Entry<T>>();

  return {
    get(key: string): T | undefined {
      const hit = map.get(key);
      if (!hit) return undefined;
      if (Date.now() > hit.exp) {
        map.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key: string, value: T) {
      map.set(key, { value, exp: Date.now() + ttlMs });
    },
    delete(key: string) {
      map.delete(key);
    },
  };
}
