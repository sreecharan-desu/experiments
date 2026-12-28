/** Tell the live server a team lobby changed so open clients refresh instantly. */
export function notifyTeamRealtime(
  teamId: string,
  kind: "play" | "roster" | "team" = "team",
) {
  if (!teamId) return;
  const base = (
    process.env.WS_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_WS_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  void fetch(`${base}/internal/team-event`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify({ teamId, kind }),
  }).catch((err) => console.error("[ws] team-event", err));
}
