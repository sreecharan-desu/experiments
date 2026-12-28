/** Tell seated players their challenge was accepted — even off the team page. */
export function notifyPlayReady(input: {
  gameId: string;
  teamId: string;
  playerIds: string[];
  accepterUsername?: string;
}) {
  const gameId = input.gameId?.trim();
  const teamId = input.teamId?.trim();
  const playerIds = (input.playerIds || []).filter(Boolean);
  if (!gameId || !teamId || !playerIds.length) return;

  const base = (
    process.env.WS_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_WS_URL ||
    "http://localhost:3001"
  ).replace(/\/$/, "");
  const secret = process.env.WS_INTERNAL_SECRET || process.env.CRON_SECRET || "";
  void fetch(`${base}/internal/play-ready`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify({
      gameId,
      teamId,
      playerIds,
      accepterUsername: input.accepterUsername || "",
    }),
  }).catch((err) => console.error("[ws] play-ready", err));
}
