const TTL_MS = 45_000;
const visitors = new Map<string, number>();

function prune(now = Date.now()) {
  for (const [id, seen] of visitors) {
    if (now - seen > TTL_MS) visitors.delete(id);
  }
}

export function pingVisitor(id: string) {
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(id)) return;
  visitors.set(id, Date.now());
}

export function onlineVisitors() {
  prune();
  return visitors.size;
}
