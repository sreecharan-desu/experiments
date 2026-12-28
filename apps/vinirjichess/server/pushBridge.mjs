/**
 * Fire-and-forget web-push via the Next.js app. The live server must not
 * import Dynamo helpers, so events are POSTed with the same secret as ticks.
 *
 * No secret → no request. Unit tests and a lone WS process stay quiet.
 */
export function notifyLive(event) {
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  if (!secret) return;

  const base = (process.env.NEXT_PUBLIC_APP_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
  void fetch(`${base}/api/internal/push`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify(event),
  }).catch((err) => {
    console.error("[push] bridge", err instanceof Error ? err.message : err);
  });
}
