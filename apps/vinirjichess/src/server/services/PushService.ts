import webpush from "web-push";
import { HttpError } from "../httpError";
import { DynamoUserRepository } from "../repository/DynamoUserRepository";
import { PushRepository, endpointIdOf } from "../repository/PushRepository";
import { TournamentRepository } from "../repository/TournamentRepository";
import type { PushPayload } from "../types/Push";
import type { Tournament, TournamentPairing } from "../types/Tournament";
import type { UserProfile } from "../types/User";
import type { FeedbackReport } from "../types/Feedback";
import { roundIntervalMsOf } from "../types/Tournament";
import { feedbackResolvedPush, gameOverPush, type LiveColor, type LiveResult } from "@/lib/pushCopy";
import {
  dispatchId,
  isGameWaitDue,
  isNextRoundSoonDue,
  isReengageDue,
  isStartDayReminderDue,
  isStartFiveReminderDue,
  isStartOneReminderDue,
  isStartSoonReminderDue,
  notifyPrefsOf,
  type NotifyKind,
} from "@/lib/pushSchedule";

const userRepo = new DynamoUserRepository();

const ICON = "/logo.png";
const SEND_POOL = 16;

let vapidReady = false;

export function vapidPublicKey() {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || "";
}

export function isPushConfigured() {
  return Boolean(
    vapidPublicKey() &&
      process.env.VAPID_PRIVATE_KEY?.trim() &&
      (process.env.VAPID_SUBJECT?.trim() || true),
  );
}

function ensureVapid() {
  if (vapidReady) return isPushConfigured();
  const publicKey = vapidPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  if (!publicKey || !privateKey) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT?.trim() || "mailto:vinirjichess@localhost",
    publicKey,
    privateKey,
  );
  vapidReady = true;
  return true;
}

function payload(partial: Omit<PushPayload, "icon" | "badge">): PushPayload {
  return { icon: ICON, badge: ICON, renotify: true, ...partial };
}

async function mapPool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  if (items.length === 0) return;
  const queue = [...items];
  const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (queue.length) {
      const item = queue.shift();
      if (item) await fn(item);
    }
  });
  await Promise.all(workers);
}

function isGone(err: unknown) {
  const status =
    err && typeof err === "object" && "statusCode" in err
      ? Number((err as { statusCode: number }).statusCode)
      : 0;
  return status === 404 || status === 410 || status === 403;
}

type SendOpts = {
  ignorePrefs?: boolean;
  urgency?: "very-low" | "low" | "normal" | "high";
  ttl?: number;
};

/** Live boards expire fast; a banner 12 hours later is noise. */
const LIVE_SEND: SendOpts = { urgency: "high", ttl: 30 * 60 };

async function sendOne(
  userId: string,
  sub: { endpoint: string; p256dh: string; auth: string; endpointId: string },
  body: PushPayload,
  opts?: SendOpts,
) {
  try {
    await webpush.sendNotification(
      {
        endpoint: sub.endpoint,
        keys: { p256dh: sub.p256dh, auth: sub.auth },
      },
      JSON.stringify(body),
      { TTL: opts?.ttl ?? 60 * 60 * 12, urgency: opts?.urgency ?? "normal" },
    );
    return "sent" as const;
  } catch (err) {
    if (isGone(err)) {
      await PushRepository.removeByKeys(userId, sub.endpointId).catch(() => undefined);
      return "gone" as const;
    }
    console.error("[push] send failed", err instanceof Error ? err.message : err);
    return "failed" as const;
  }
}

async function loadUsers(userIds: string[]) {
  const unique = [...new Set(userIds.filter(Boolean))];
  const rows = await Promise.all(unique.map((id) => userRepo.getUserByUid(id)));
  const map = new Map<string, UserProfile>();
  unique.forEach((id, i) => {
    const row = rows[i];
    if (row) map.set(id, row);
  });
  return map;
}

type SendStats = { sent: number; skipped: number; failed: number; gone: number };

async function sendToUsers(
  userIds: string[],
  body: PushPayload,
  kind: NotifyKind,
  opts?: SendOpts,
): Promise<SendStats> {
  const stats: SendStats = { sent: 0, skipped: 0, failed: 0, gone: 0 };
  if (!ensureVapid()) {
    stats.skipped += userIds.length;
    return stats;
  }

  const users = await loadUsers(userIds);
  const eligible = [...new Set(userIds)].filter((id) => {
    const user = users.get(id);
    if (!user) {
      stats.skipped += 1;
      return false;
    }
    if (!opts?.ignorePrefs && !notifyPrefsOf(user.notify)[kind]) {
      stats.skipped += 1;
      return false;
    }
    return true;
  });

  const deliveries: { userId: string; sub: Awaited<ReturnType<typeof PushRepository.listForUser>>[number] }[] =
    [];
  for (const userId of eligible) {
    const subs = await PushRepository.listForUser(userId);
    if (subs.length === 0) {
      stats.skipped += 1;
      continue;
    }
    for (const sub of subs) deliveries.push({ userId, sub });
  }

  await mapPool(deliveries, SEND_POOL, async ({ userId, sub }) => {
    const result = await sendOne(userId, sub, body, opts);
    stats[result === "sent" ? "sent" : result === "gone" ? "gone" : "failed"] += 1;
  });

  return stats;
}

function addStats(into: SendStats, extra: SendStats) {
  into.sent += extra.sent;
  into.skipped += extra.skipped;
  into.failed += extra.failed;
  into.gone += extra.gone;
}

async function claimAndSend(
  id: string,
  kind: NotifyKind,
  userIds: string[],
  body: PushPayload,
) {
  if (userIds.length === 0) return { claimed: false, stats: { sent: 0, skipped: 0, failed: 0, gone: 0 } };
  const claimed = await PushRepository.claimDispatch(id, kind);
  if (!claimed) return { claimed: false, stats: { sent: 0, skipped: 0, failed: 0, gone: 0 } };
  const stats = await sendToUsers(userIds, body, kind);
  return { claimed: true, stats };
}

function pairingPlayers(p: TournamentPairing) {
  if (p.bye || !p.gameId) return [];
  return [p.whiteUserId, p.blackUserId].filter(Boolean);
}

function boardReadyCopy(tournament: Tournament, p: TournamentPairing, userId: string) {
  const asWhite = p.whiteUserId === userId;
  const opponent = asWhite ? p.blackUsername : p.whiteUsername;
  const colour = asWhite ? "white" : "black";
  return payload({
    title: `${tournament.name} — board ${p.boardNumber} is ready`,
    body: `You are ${colour} against ${opponent}.`,
    url: `/play/live/${p.gameId}`,
    tag: `game-${p.gameId}-ready`,
  });
}

export const PushService = {
  isConfigured: isPushConfigured,
  publicKey: vapidPublicKey,

  async subscribe(
    userId: string,
    input: { endpoint: string; keys: { p256dh?: string; auth?: string } },
    userAgent?: string,
  ) {
    const endpoint = input.endpoint?.trim();
    const p256dh = input.keys?.p256dh?.trim();
    const auth = input.keys?.auth?.trim();
    if (!endpoint || !endpoint.startsWith("https://") || !p256dh || !auth) {
      throw new Error("That push subscription is not valid.");
    }
    const now = new Date().toISOString();
    const existing = (await PushRepository.listForUser(userId)).find(
      (s) => s.endpoint === endpoint,
    );
    await PushRepository.upsert({
      userId,
      endpointId: endpointIdOf(endpoint),
      endpoint,
      p256dh,
      auth,
      userAgent: userAgent?.slice(0, 240),
      createdAt: existing?.createdAt ?? now,
      lastSeenAt: now,
    });
  },

  async unsubscribe(userId: string, endpoint: string) {
    if (!endpoint) return;
    await PushRepository.remove(userId, endpoint);
  },

  async notifyGameOver(input: {
    gameId: string;
    result: LiveResult;
    reason: string;
    white: { uid?: string; isBot?: boolean };
    black: { uid?: string; isBot?: boolean };
  }) {
    if (!input.gameId) return;
    if (input.result !== "white" && input.result !== "black" && input.result !== "draw") return;
    const seats: { color: LiveColor; uid: string; isBot?: boolean }[] = [
      { color: "white", uid: input.white.uid ?? "", isBot: input.white.isBot },
      { color: "black", uid: input.black.uid ?? "", isBot: input.black.isBot },
    ];
    await Promise.all(
      seats
        .filter((seat) => seat.uid && !seat.isBot)
        .map((seat) => {
          const copy = gameOverPush(input.result, input.reason, seat.color);
          return sendToUsers(
            [seat.uid],
            payload({
              ...copy,
              url: `/play/live/${input.gameId}`,
              tag: `game-${input.gameId}-over`,
            }),
            "games",
            LIVE_SEND,
          );
        }),
    );
  },

  async notifyOpponentLeft(input: { gameId: string; goneUsername: string; toUserId: string }) {
    if (!input.toUserId || !input.gameId) return;
    return sendToUsers(
      [input.toUserId],
      payload({
        title: `${input.goneUsername} left the board`,
        body: "They can rejoin. You can claim if they stay gone.",
        url: `/play/live/${input.gameId}`,
        tag: `game-${input.gameId}-left`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyDrawOffer(input: { gameId: string; fromUsername: string; toUserId: string }) {
    if (!input.toUserId || !input.gameId) return;
    return sendToUsers(
      [input.toUserId],
      payload({
        title: `${input.fromUsername} offers a draw`,
        body: "Open the board to accept or decline.",
        url: `/play/live/${input.gameId}`,
        tag: `game-${input.gameId}-draw`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyDrawDeclined(input: { gameId: string; byUsername: string; toUserId: string }) {
    if (!input.toUserId || !input.gameId) return;
    return sendToUsers(
      [input.toUserId],
      payload({
        title: `${input.byUsername} declined the draw`,
        body: "The game continues — your move is still on.",
        url: `/play/live/${input.gameId}`,
        tag: `game-${input.gameId}-draw-no`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyEnrolled(input: { tournamentId: string; name: string; userIds: string[] }) {
    return sendToUsers(
      input.userIds,
      payload({
        title: `You're in ${input.name}`,
        body: "We'll ping you 5 minutes and 1 minute before it starts.",
        url: `/tournaments/${input.tournamentId}`,
        tag: `tourney-${input.tournamentId}-enrolled`,
      }),
      "tournaments",
    );
  },

  async notifyLeftTournament(input: { tournamentId: string; name: string; userId: string }) {
    if (!input.userId) return;
    return sendToUsers(
      [input.userId],
      payload({
        title: `You left ${input.name}`,
        body: "You're off the list. You can join again while it's open.",
        url: `/tournaments/${input.tournamentId}`,
        tag: `tourney-${input.tournamentId}-left`,
      }),
      "tournaments",
    );
  },

  async notifyTournamentCancelled(input: { tournamentId: string; name: string; userIds: string[] }) {
    return claimAndSend(
      dispatchId.cancelled(input.tournamentId),
      "tournaments",
      input.userIds,
      payload({
        title: `${input.name} was cancelled`,
        body: "The event is off. Watch the team page for a new date.",
        url: `/tournaments/${input.tournamentId}`,
        tag: `tourney-${input.tournamentId}-cancelled`,
      }),
    );
  },

  async notifyTournamentFinished(input: { tournamentId: string; name: string; userIds: string[] }) {
    return claimAndSend(
      dispatchId.finished(input.tournamentId),
      "tournaments",
      input.userIds,
      payload({
        title: `${input.name} is finished`,
        body: "Standings are up — open the event to see how you placed.",
        url: `/tournaments/${input.tournamentId}`,
        tag: `tourney-${input.tournamentId}-done`,
      }),
    );
  },

  /** Called after a new Swiss round is written. Failures must not block pairing. */
  async notifyBoardReady(tournament: Tournament, pairings: TournamentPairing[]) {
    if (!ensureVapid()) return;
    const boards = pairings.filter((p) => !p.bye && p.gameId);
    let i = 0;
    const workers = Array.from({ length: Math.min(8, boards.length) }, async () => {
      while (i < boards.length) {
        const p = boards[i];
        i += 1;
        const id = dispatchId.boardReady(p.gameId!);
        const claimed = await PushRepository.claimDispatch(id, "games");
        if (!claimed) continue;
        await Promise.all(
          pairingPlayers(p).map((userId) => sendToUsers([userId], boardReadyCopy(tournament, p, userId), "games")),
        );
      }
    });
    await Promise.all(workers);
  },

  /**
   * 24h / 30m / 5m / 1m start pings plus next-round and empty-board nudges.
   * Safe to call from the live-server 4s tick so the 1-minute alert can land.
   */
  async notifyTournamentWindows(now = Date.now()) {
    const totals: SendStats & { claimed: number } = {
      sent: 0,
      skipped: 0,
      failed: 0,
      gone: 0,
      claimed: 0,
    };
    if (!ensureVapid()) return { ...totals, configured: false };

    const tournaments = await TournamentRepository.listActive();

    for (const tournament of tournaments) {
      const players = (await TournamentRepository.listEntries(tournament.tournamentId))
        .filter((e) => e.status === "joined")
        .map((e) => e.userId);

      if (isStartDayReminderDue(tournament.startsAt, now)) {
        const result = await claimAndSend(
          dispatchId.startDay(tournament.tournamentId),
          "tournaments",
          players,
          payload({
            title: `${tournament.name} starts tomorrow`,
            body: "Pairings open when the hall clock hits the start time.",
            url: `/tournaments/${tournament.tournamentId}`,
            tag: `tourney-${tournament.tournamentId}-24h`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }

      if (isStartSoonReminderDue(tournament.startsAt, now)) {
        const result = await claimAndSend(
          dispatchId.startSoon(tournament.tournamentId),
          "tournaments",
          players,
          payload({
            title: `${tournament.name} starts soon`,
            body: "Get to the hall — first round is about to pair.",
            url: `/tournaments/${tournament.tournamentId}`,
            tag: `tourney-${tournament.tournamentId}-30m`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }

      if (isStartFiveReminderDue(tournament.startsAt, now)) {
        const result = await claimAndSend(
          dispatchId.startFive(tournament.tournamentId),
          "tournaments",
          players,
          payload({
            title: `${tournament.name} starts in 5 minutes`,
            body: "Open the event and sit at your board.",
            url: `/tournaments/${tournament.tournamentId}`,
            tag: `tourney-${tournament.tournamentId}-5m`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }

      if (isStartOneReminderDue(tournament.startsAt, now)) {
        const result = await claimAndSend(
          dispatchId.startOne(tournament.tournamentId),
          "tournaments",
          players,
          payload({
            title: `${tournament.name} starts in 1 minute`,
            body: "Boards are about to open — get to the hall.",
            url: `/tournaments/${tournament.tournamentId}`,
            tag: `tourney-${tournament.tournamentId}-1m`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }

      if (
        tournament.nextRoundAt &&
        isNextRoundSoonDue(
          tournament.nextRoundAt,
          roundIntervalMsOf(tournament),
          now,
        )
      ) {
        const next = tournament.currentRound + 1;
        const result = await claimAndSend(
          dispatchId.nextRound(tournament.tournamentId, next),
          "tournaments",
          players,
          payload({
            title: `${tournament.name} — next round shortly`,
            body: `Round ${next} is about to be paired.`,
            url: `/tournaments/${tournament.tournamentId}`,
            tag: `tourney-${tournament.tournamentId}-r${next}`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }

      if (tournament.status !== "in_progress") continue;

      const pairings = await TournamentRepository.listPairings(tournament.tournamentId);
      for (const p of pairings) {
        if (p.bye || p.result || p.startedAt || !p.pairedAt || !p.gameId) continue;
        if (!isGameWaitDue(p.pairedAt, now)) continue;
        const result = await claimAndSend(
          dispatchId.gameWait(p.gameId),
          "games",
          pairingPlayers(p),
          payload({
            title: `Your opponent is waiting — board ${p.boardNumber}`,
            body: `${tournament.name}: sit down so the clock can start.`,
            url: `/play/live/${p.gameId}`,
            tag: `game-${p.gameId}-wait`,
          }),
        );
        if (result.claimed) totals.claimed += 1;
        addStats(totals, result.stats);
      }
    }

    return { ...totals, configured: true };
  },

  /** One banner per profile save so the player sees the channel is live. */
  async notifyAccountChange(userId: string, summary: string) {
    if (!ensureVapid()) return { sent: 0, skipped: 1, failed: 0, gone: 0 };
    const stamp = Date.now();
    return sendToUsers(
      [userId],
      payload({
        title: "Your Vinirji Chess account",
        body: summary,
        url: "/profile",
        tag: `account-${userId}-${stamp}`,
      }),
      "reengage",
      { ignorePrefs: true },
    );
  },

  async tick(now = Date.now()) {
    const totals = await this.notifyTournamentWindows(now);
    if (!totals.configured) return totals;

    const subs = await PushRepository.listAll();
    const byUser = new Map<string, typeof subs>();
    for (const sub of subs) {
      const list = byUser.get(sub.userId) ?? [];
      list.push(sub);
      byUser.set(sub.userId, list);
    }

    for (const userId of byUser.keys()) {
      const user = await userRepo.getUserByUid(userId);
      if (!user || !notifyPrefsOf(user.notify).reengage) continue;
      if (!isReengageDue(user.lastActiveAt, user.createdAt, now)) continue;
      const result = await claimAndSend(
        dispatchId.reengage(userId, now),
        "reengage",
        [userId],
        payload({
          title: "The board misses you",
          body: "A puzzle or a rapid game is waiting at Vinirji Chess.",
          url: "/",
          tag: `reengage-${userId}`,
        }),
      );
      if (result.claimed) totals.claimed += 1;
      addStats(totals, result.stats);
    }

    return { ...totals, configured: true };
  },

  async requirePushSubscription(userId: string) {
    const subs = await PushRepository.listForUser(userId);
    if (subs.length === 0) {
      throw new HttpError("Enable notifications to challenge teammates.", 403);
    }
  },

  async notifyPlayRequestReceived(input: {
    teamId: string;
    requestId: string;
    toUserId: string;
    fromUsername: string;
  }) {
    if (!ensureVapid()) return { sent: 0, skipped: 1, failed: 0, gone: 0 };
    return sendToUsers(
      [input.toUserId],
      payload({
        title: `${input.fromUsername} challenged you`,
        body: "Tap to accept and sit at the board.",
        url: `/teams/${input.teamId}?challenge=${input.requestId}`,
        tag: `team-play-${input.requestId}`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyOpenChallengePosted(input: {
    teamId: string;
    requestId: string;
    recipientIds: string[];
    fromUsername: string;
  }) {
    if (!ensureVapid() || input.recipientIds.length === 0) {
      return { sent: 0, skipped: input.recipientIds.length, failed: 0, gone: 0 };
    }
    return sendToUsers(
      input.recipientIds,
      payload({
        title: `${input.fromUsername} posted an open challenge`,
        body: "First to accept gets the board.",
        url: `/teams/${input.teamId}?challenge=${input.requestId}`,
        tag: `team-open-${input.requestId}`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyPlayRequestAccepted(input: {
    gameId: string;
    playerIds: string[];
    accepterUsername: string;
  }) {
    if (!ensureVapid()) return { sent: 0, skipped: 1, failed: 0, gone: 0 };
    return sendToUsers(
      input.playerIds,
      payload({
        title: "Game ready — tap to play",
        body: `${input.accepterUsername} accepted. The clock starts when you both sit.`,
        url: `/play/live/${input.gameId}`,
        tag: `game-${input.gameId}-ready`,
      }),
      "games",
      LIVE_SEND,
    );
  },

  async notifyFeedbackResolved(report: FeedbackReport) {
    if (!ensureVapid() || !report.userId) {
      return { sent: 0, skipped: 1, failed: 0, gone: 0 };
    }
    const copy = feedbackResolvedPush(report.kind, report.message);
    return sendToUsers(
      [report.userId],
      payload({
        title: copy.title,
        body: copy.body,
        url: report.pagePath || "/",
        tag: `feedback-resolved-${report.reportId}`,
      }),
      "games",
      { ignorePrefs: true, urgency: "normal", ttl: 24 * 60 * 60 },
    );
  },
};
