/**
 * Fire-and-forget broadcast of live games to LiveChessCloud
 * (livechesscloud.com) so tournament games can be watched worldwide.
 *
 * No credentials → no request. Local dev, tests, and any deployment without
 * broadcast configured stay completely quiet and pay zero latency.
 *
 * Env:
 *   LIVECHESSCLOUD_URL   base URL of the broadcast API (no trailing slash)
 *   LIVECHESSCLOUD_TOKEN  bearer token issued by LiveChessCloud
 */
const BROADCAST_URL = (process.env.LIVECHESSCLOUD_URL || "").replace(/\/$/, "");
const BROADCAST_TOKEN = process.env.LIVECHESSCLOUD_TOKEN || "";

export const broadcastEnabled = Boolean(BROADCAST_URL && BROADCAST_TOKEN);

export function broadcastLive(event) {
  if (!broadcastEnabled) return;
  void fetch(`${BROADCAST_URL}/api/broadcast`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${BROADCAST_TOKEN}`,
    },
    body: JSON.stringify(event),
  }).catch((err) => {
    console.error("[broadcast] bridge", err instanceof Error ? err.message : err);
  });
}
