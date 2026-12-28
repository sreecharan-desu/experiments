import { randomInt } from "crypto";
import { HttpError } from "../httpError";
import {
  FriendlyGameRepository,
  friendlyGameId,
  newRequestId,
  TeamPlayRequestRepository,
} from "../repository/TeamPlayRequestRepository";
import { TeamService } from "./TeamService";
import { PushService } from "./PushService";
import type { UserProfile } from "../types/User";
import type {
  ColorPreference,
  TeamLiveGame,
  TeamPlayRequest,
  TeamPlayRequestKind,
  TeamPlayTimeControl,
} from "../types/TeamPlayRequest";
import { DynamoService } from "../aws/dynamoService";
import {
  TEAM_PLAY_REQUEST_TTL_MS,
  toWsTimeControl,
} from "../types/TeamPlayRequest";
import { wakeLiveGames } from "@/lib/wakeLiveGames";
import { notifyTeamRealtime } from "@/lib/notifyTeamRealtime";
import { notifyPlayReady } from "@/lib/notifyPlayReady";
import { notifyPlayChallenge } from "@/lib/notifyPlayChallenge";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rateLimit";

function pingPush(label: string, run: () => Promise<unknown>) {
  void run().catch((err) => console.error(`[push] ${label}`, err));
}

export function isPlayRequestExpired(request: TeamPlayRequest, now = Date.now()) {
  if (request.status !== "pending") return false;
  return new Date(request.expiresAt).getTime() <= now;
}

/** Assign seats from the challenger's color preference. */
export function assignFriendlyColors(
  preference: ColorPreference,
  challengerId: string,
  opponentId: string,
): { whiteUserId: string; blackUserId: string } {
  if (preference === "white") {
    return { whiteUserId: challengerId, blackUserId: opponentId };
  }
  if (preference === "black") {
    return { whiteUserId: opponentId, blackUserId: challengerId };
  }
  const swap = randomInt(2) === 1;
  return swap
    ? { whiteUserId: opponentId, blackUserId: challengerId }
    : { whiteUserId: challengerId, blackUserId: opponentId };
}

async function expireIfNeeded(request: TeamPlayRequest) {
  if (!isPlayRequestExpired(request)) return request;
  if (request.status !== "pending") return request;
  const expired = { ...request, status: "expired" as const };
  await TeamPlayRequestRepository.save(expired);
  return expired;
}

function assertRateLimit(uid: string) {
  const limited = checkRateLimit(`team-play:${uid}`, RATE_LIMITS.TEAM_PLAY_REQUEST);
  if (!limited.success) {
    throw new HttpError("Too many play requests — try again later.", 429);
  }
}

export const TeamPlayRequestService = {
  async list(teamId: string, profile: UserProfile) {
    await TeamService.requireMember(teamId, profile.uid);
    const rows = await TeamPlayRequestRepository.listForTeam(teamId);
    const now = Date.now();
    const active = await Promise.all(rows.map((r) => expireIfNeeded(r)));
    return active
      .filter((r) => {
        if (r.status === "cancelled" || r.status === "declined") return false;
        if (r.status === "pending" && isPlayRequestExpired(r, now)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },


  /** Live boards across every team the caller belongs to where they have a seat. */
  async listMyLiveGames(profile: UserProfile): Promise<TeamLiveGame[]> {
    const rows = await TeamService.listForUser(profile.uid);
    const out: TeamLiveGame[] = [];
    for (const row of rows) {
      if (row.pending) continue;
      const games = await this.listLiveGames(row.team.teamId, profile);
      for (const g of games) {
        if (g.youPlay) out.push(g);
      }
    }
    out.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return out;
  },

  /**
   * Cross-team play inbox for the signed-in user:
   * - incoming: direct challenges to them + open challenges they can take
   * - outgoing: their pending challenges waiting on someone
   */
  async listMyInbox(profile: UserProfile): Promise<{
    incoming: TeamPlayRequest[];
    outgoing: TeamPlayRequest[];
  }> {
    const rows = await TeamService.listForUser(profile.uid);
    const incoming: TeamPlayRequest[] = [];
    const outgoing: TeamPlayRequest[] = [];
    const now = Date.now();

    for (const row of rows) {
      if (row.pending) continue;
      const teamId = row.team.teamId;
      const reqs = await TeamPlayRequestRepository.listForTeam(teamId);
      for (const raw of reqs) {
        const r = await expireIfNeeded(raw);
        if (r.status !== "pending") continue;
        if (isPlayRequestExpired(r, now)) continue;
        if (r.fromUserId === profile.uid) {
          outgoing.push(r);
          continue;
        }
        if (r.kind === "direct" && r.toUserId === profile.uid) {
          incoming.push(r);
          continue;
        }
        if (r.kind === "open") {
          incoming.push(r);
        }
      }
    }

    const byNewest = (a: TeamPlayRequest, b: TeamPlayRequest) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    incoming.sort(byNewest);
    outgoing.sort(byNewest);
    return { incoming, outgoing };
  },

  async listLiveGames(teamId: string, profile: UserProfile): Promise<TeamLiveGame[]> {
    await TeamService.requireMember(teamId, profile.uid);
    const rows = await TeamPlayRequestRepository.listForTeam(teamId);
    const accepted = rows.filter((r) => r.status === "accepted" && r.gameId);
    if (!accepted.length) return [];

    const START_FEN =
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
    const wsBase = (
      process.env.WS_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_WS_URL ||
      "http://localhost:3001"
    ).replace(/\/$/, "");

    const live: TeamLiveGame[] = [];
    for (const req of accepted) {
      const gameId = req.gameId!;
      const friendly = await FriendlyGameRepository.get(gameId);
      // Seed gone / overwritten as finished game without kind — treat as done.
      if (friendly && friendly.status === "finished") continue;
      if (!friendly) {
        // Finished persist may drop seed shape; skip ended boards.
        const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";
        const raw = await DynamoService.getItem<Record<string, unknown>>(GAMES_TABLE, {
          gameId,
        });
        if (!raw || String(raw.status) === "finished") continue;
      }

      const whiteUserId = friendly?.whiteUserId;
      const blackUserId = friendly?.blackUserId;
      if (!whiteUserId || !blackUserId || !friendly) continue;

      let fen = START_FEN;
      let status: TeamLiveGame["status"] = "waiting";
      try {
        const snap = await fetch(`${wsBase}/games/${encodeURIComponent(gameId)}/snapshot`, {
          cache: "no-store",
          signal: AbortSignal.timeout(800),
        });
        if (snap.ok) {
          const body = (await snap.json()) as { fen?: string; status?: string };
          if (body.fen) fen = body.fen;
          if (body.status === "active" || body.status === "waiting" || body.status === "finished") {
            status = body.status;
          }
        }
      } catch {
        /* live server optional */
      }
      if (status === "finished") continue;

      let youPlay: "white" | "black" | undefined;
      if (profile.uid === whiteUserId) youPlay = "white";
      else if (profile.uid === blackUserId) youPlay = "black";

      live.push({
        gameId,
        teamId,
        status,
        whiteUserId,
        blackUserId,
        whiteUsername: friendly.whiteUsername,
        blackUsername: friendly.blackUsername,
        timeControl: friendly.timeControl,
        fen,
        createdAt: friendly.createdAt || req.createdAt,
        youPlay,
      });
    }

    live.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    return live;
  },

  async create(
    teamId: string,
    profile: UserProfile,
    input: {
      kind: TeamPlayRequestKind;
      toUserId?: string;
      timeControl: TeamPlayTimeControl;
      colorPreference: ColorPreference;
    },
  ) {
    await TeamService.requireMember(teamId, profile.uid);
    assertRateLimit(profile.uid);

    const members = await TeamService.listMembersPublic(teamId);
    const memberIds = new Set(members.map((m) => m.userId));

    if (input.kind === "direct") {
      const toUserId = input.toUserId?.trim();
      if (!toUserId) throw new HttpError("Pick a teammate to challenge.", 400);
      if (toUserId === profile.uid) throw new HttpError("You cannot challenge yourself.", 400);
      if (!memberIds.has(toUserId)) {
        throw new HttpError("That player is not on this team.", 400);
      }
    }

    const now = Date.now();
    const createdAt = new Date(now).toISOString();
    const request: TeamPlayRequest = {
      requestId: newRequestId(),
      teamId,
      kind: input.kind,
      fromUserId: profile.uid,
      fromUsername: profile.username,
      toUserId: input.kind === "direct" ? input.toUserId : undefined,
      status: "pending",
      timeControl: input.timeControl,
      colorPreference: input.colorPreference,
      createdAt,
      expiresAt: new Date(now + TEAM_PLAY_REQUEST_TTL_MS).toISOString(),
    };

    await TeamPlayRequestRepository.create(request);
    notifyTeamRealtime(teamId, "play");

    if (input.kind === "direct" && input.toUserId) {
      pingPush("play-request-direct", () =>
        PushService.notifyPlayRequestReceived({
          teamId,
          requestId: request.requestId,
          toUserId: input.toUserId!,
          fromUsername: profile.username,
        }),
      );
      notifyPlayChallenge({
        teamId,
        requestId: request.requestId,
        kind: "direct",
        fromUsername: profile.username,
        playerIds: [input.toUserId],
        timeControl: input.timeControl,
      });
    } else {
      const recipients = members
        .map((m) => m.userId)
        .filter((id) => id !== profile.uid);
      pingPush("play-request-open", () =>
        PushService.notifyOpenChallengePosted({
          teamId,
          requestId: request.requestId,
          recipientIds: recipients,
          fromUsername: profile.username,
        }),
      );
      notifyPlayChallenge({
        teamId,
        requestId: request.requestId,
        kind: "open",
        fromUsername: profile.username,
        playerIds: recipients,
        timeControl: input.timeControl,
      });
    }

    return request;
  },

  async accept(teamId: string, requestId: string, profile: UserProfile) {
    await TeamService.requireMember(teamId, profile.uid);

    const request = await TeamPlayRequestRepository.get(requestId);
    if (!request || request.teamId !== teamId) {
      throw new HttpError("Play request not found.", 404);
    }

    const fresh = await expireIfNeeded(request);
    if (fresh.status !== "pending") {
      throw new HttpError("This challenge is no longer available.", 409);
    }

    if (request.kind === "direct") {
      if (request.toUserId !== profile.uid) {
        throw new HttpError("This challenge was not sent to you.", 403);
      }
    } else if (request.fromUserId === profile.uid) {
      throw new HttpError("You cannot accept your own open challenge.", 400);
    }

    const seats = assignFriendlyColors(
      request.colorPreference,
      request.fromUserId,
      profile.uid,
    );

    const whiteUsername =
      seats.whiteUserId === request.fromUserId
        ? request.fromUsername
        : profile.username;
    const blackUsername =
      seats.blackUserId === request.fromUserId
        ? request.fromUsername
        : profile.username;

    const gameId = friendlyGameId(teamId, requestId);
    const wsTc = toWsTimeControl(request.timeControl);

    const gameSeed = {
      gameId,
      kind: "team_friendly" as const,
      teamId,
      playRequestId: requestId,
      status: "waiting" as const,
      whiteUserId: seats.whiteUserId,
      blackUserId: seats.blackUserId,
      whiteUsername,
      blackUsername,
      timeControl: wsTc,
      userId: seats.whiteUserId,
      opponentUserId: seats.blackUserId,
      createdAt: new Date().toISOString(),
    };

    const accepted = await TeamPlayRequestRepository.acceptPending(requestId, {
      acceptedByUserId: profile.uid,
      acceptedByUsername: profile.username,
      gameId,
    });
    if (!accepted) {
      throw new HttpError("Someone else accepted this challenge first.", 409);
    }

    await FriendlyGameRepository.createSeed(gameSeed);
    wakeLiveGames([gameId]);

    const playerIds = [seats.whiteUserId, seats.blackUserId];
    pingPush("play-request-accepted", () =>
      PushService.notifyPlayRequestAccepted({
        gameId,
        playerIds,
        accepterUsername: profile.username,
      }),
    );

    notifyTeamRealtime(teamId, "play");
    // Challenger only — accepter already opens from the Accept click.
    notifyPlayReady({
      gameId,
      teamId,
      playerIds: playerIds.filter((id) => id !== profile.uid),
      accepterUsername: profile.username,
    });
    return { requestId, ...gameSeed };
  },

  async decline(teamId: string, requestId: string, profile: UserProfile) {
    await TeamService.requireMember(teamId, profile.uid);

    const request = await TeamPlayRequestRepository.get(requestId);
    if (!request || request.teamId !== teamId) {
      throw new HttpError("Play request not found.", 404);
    }
    if (request.kind !== "direct") {
      throw new HttpError("Open challenges cannot be declined — wait for someone to accept or cancel.", 400);
    }
    if (request.toUserId !== profile.uid) {
      throw new HttpError("This challenge was not sent to you.", 403);
    }
    if (request.status !== "pending") {
      throw new HttpError("This challenge is no longer pending.", 409);
    }

    await TeamPlayRequestRepository.save({ ...request, status: "declined" });
    notifyTeamRealtime(teamId, "play");
    return { declined: true };
  },

  async cancel(teamId: string, requestId: string, profile: UserProfile) {
    await TeamService.requireMember(teamId, profile.uid);

    const request = await TeamPlayRequestRepository.get(requestId);
    if (!request || request.teamId !== teamId) {
      throw new HttpError("Play request not found.", 404);
    }
    if (request.fromUserId !== profile.uid) {
      throw new HttpError("Only the sender can cancel this request.", 403);
    }
    if (request.status !== "pending") {
      throw new HttpError("This request is no longer pending.", 409);
    }

    await TeamPlayRequestRepository.save({ ...request, status: "cancelled" });
    notifyTeamRealtime(teamId, "play");
    return { cancelled: true };
  },
};
