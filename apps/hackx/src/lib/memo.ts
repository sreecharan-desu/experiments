type Entry<T> = { value: T; exp: number };

export function memoTtl<T>(ttlMs: number) {
  const store = new Map<string, Entry<T>>();
  const inflight = new Map<string, Promise<T>>();

  return {
    get(key: string, load: () => Promise<T>): Promise<T> {
      const hit = store.get(key);
      if (hit && hit.exp > Date.now()) return Promise.resolve(hit.value);
      const pending = inflight.get(key);
      if (pending) return pending;
      const task = load()
        .then((value) => {
          store.set(key, { value, exp: Date.now() + ttlMs });
          inflight.delete(key);
          return value;
        })
        .catch((error) => {
          inflight.delete(key);
          throw error;
        });
      inflight.set(key, task);
      return task;
    },
    clear(key?: string) {
      if (key) {
        store.delete(key);
        inflight.delete(key);
        return;
      }
      store.clear();
      inflight.clear();
    },
  };
}
