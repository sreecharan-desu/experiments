/** Realtime ping so recipients get an in-app challenge toast immediately. */
export function notifyPlayChallenge(input: {
  teamId: string;
  requestId: string;
  kind: "direct" | "open";
  fromUsername: string;
  playerIds: string[];
  timeControl?: { initialMs: number; incrementMs: number };
}) {
  const teamId = input.teamId?.trim();
  const requestId = input.requestId?.trim();
  const playerIds = (input.playerIds || []).filter(Boolean);
  if (!teamId || !requestId || !playerIds.length) return;

  const base = (
    process.env.WS_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_WS_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  void fetch(`${base}/internal/play-challenge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify({
      teamId,
      requestId,
      kind: input.kind,
      fromUsername: input.fromUsername || "",
      playerIds,
      timeControl: input.timeControl,
    }),
  }).catch((err) => console.error("[ws] play-challenge", err));
}
