/** Ask the live server to sit engine seats on newly created boards. */
export function wakeLiveGames(gameIds: string[]) {
  if (!gameIds.length) return;
  const base = (
    process.env.WS_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_WS_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  void fetch(`${base}/internal/wake`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify({ gameIds }),
  }).catch((err) => console.error("[ws] wake", err));
}
