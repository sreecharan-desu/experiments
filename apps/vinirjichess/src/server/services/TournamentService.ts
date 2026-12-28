import { randomUUID } from "crypto";
import { TournamentRepository } from "../repository/TournamentRepository";
import { TeamService } from "./TeamService";
import { HttpError } from "../httpError";
import {
  canLateJoin,
  roundIntervalMsOf,
  timeControlCategory,
  tournamentHasStarted,
  type Tournament,
  type TournamentEntry,
  type TournamentPairing,
} from "../types/Tournament";
import type { UserProfile } from "../types/User";
import { pairingAbandonMs } from "../../lib/connectionRules";
import { sanitizeString } from "@/lib/validation";
import { DEFAULT_RATING } from "@/lib/constants";
import { MAX_TOURNAMENT_PLAYERS } from "@/lib/capacity";
import { isApprovedMember } from "../types/Team";
import {
  computeStandings,
  isRoundComplete,
  pairRound,
  type SwissPlayer,
  type SwissResult,
} from "@/lib/swiss";

function pingPush(label: string, run: () => Promise<unknown>) {
  void run().catch((err) => console.error(`[push] ${label}`, err));
}

/** Pairings carry everything the Swiss engine needs to replay the event. */
function toSwissResults(pairings: TournamentPairing[]): SwissResult[] {
  return pairings.map((p) => ({
    round: p.round,
    whiteUserId: p.whiteUserId,
    blackUserId: p.blackUserId,
    result: p.result,
    bye: p.bye,
  }));
}

function toSwissPlayers(entries: TournamentEntry[]): SwissPlayer[] {
  return entries.map((e) => ({
    userId: e.userId,
    username: e.username,
    rating: e.rating,
  }));
}

/**
 * Boards nobody ever sat at would otherwise block Swiss auto-advance forever.
 * Once the live room marks startedAt, this leaves the game alone.
 */
async function expireUnstartedPairings(
  tournament: Tournament,
  pairings: TournamentPairing[],
  now: number,
) {
  const limit = pairingAbandonMs(tournament.timeControl);
  const stale = pairings.filter((p) => {
    if (p.bye || p.result || p.startedAt || !p.pairedAt) return false;
    return now - new Date(p.pairedAt).getTime() >= limit;
  });
  if (stale.length === 0) return false;
  await Promise.all(
    stale.map((p) =>
      TournamentRepository.setPairingResult(tournament.tournamentId, p.round, p.boardNumber, "draw"),
    ),
  );
  return true;
}

import { wakeLiveGames } from "@/lib/wakeLiveGames";

export const TournamentService = {
  async get(tournamentId: string) {
    const tournament = await TournamentRepository.get(tournamentId);
    if (!tournament) throw new HttpError("Tournament not found", 404);
    return tournament;
  },

  /** Loads a tournament only if the caller belongs to the team that owns it. */
  async getForMember(tournamentId: string, userId: string) {
    const tournament = await this.get(tournamentId);
    await TeamService.requireMember(tournament.teamId, userId);
    return tournament;
  },

  /** Team members plus site admins — used for viewing and spectating. */
  async getForViewer(tournamentId: string, profile: UserProfile) {
    const tournament = await this.get(tournamentId);
    if ((profile.role ?? "student") === "admin") return tournament;
    try {
      await TeamService.requireMember(tournament.teamId, profile.uid);
    } catch (err) {
      if (err instanceof HttpError && err.status === 404) {
        throw new HttpError(
          "You are not part of this tournament. Ask the team admin for an invite code.",
          403,
        );
      }
      throw err;
    }
    return tournament;
  },

  async listForTeam(teamId: string) {
    return TournamentRepository.listForTeam(teamId);
  },

  async create(leader: UserProfile, teamId: string, input: Record<string, unknown>) {
    const name = sanitizeString(String(input.name ?? ""), 80);
    if (!name) throw new HttpError("Tournament needs a name.", 400);

    const startsAt = String(input.startsAt ?? "");
    if (Number.isNaN(new Date(startsAt).getTime())) {
      throw new HttpError("Start time is not a valid date.", 400);
    }
    if (new Date(startsAt).getTime() < Date.now() - 60_000) {
      throw new HttpError("Start time has to be in the future.", 400);
    }

    const initial = Number(input.initial ?? 600_000);
    const increment = Number(input.increment ?? 0);
    if (!Number.isFinite(initial) || initial < 30_000 || initial > 5_400_000) {
      throw new HttpError("Base time must be between 30 seconds and 90 minutes.", 400);
    }
    if (!Number.isFinite(increment) || increment < 0 || increment > 60_000) {
      throw new HttpError("Increment must be between 0 and 60 seconds.", 400);
    }

    const totalRounds = Number(input.totalRounds ?? 5);
    if (!Number.isInteger(totalRounds) || totalRounds < 1 || totalRounds > 15) {
      throw new HttpError("A Swiss event runs between 1 and 15 rounds.", 400);
    }

    const maxPlayers = Number(input.maxPlayers ?? 32);
    if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > MAX_TOURNAMENT_PLAYERS) {
      throw new HttpError(`Player limit must be between 2 and ${MAX_TOURNAMENT_PLAYERS}.`, 400);
    }

    const tournament: Tournament = {
      tournamentId: `t_${randomUUID()}`,
      teamId,
      name,
      description: sanitizeString(String(input.description ?? ""), 400) || undefined,
      startsAt: new Date(startsAt).toISOString(),
      status: "open",
      timeControl: { initial, increment },
      totalRounds,
      currentRound: 0,
      maxPlayers,
      roundIntervalMs: Number.isFinite(Number(input.roundIntervalMs))
        ? Math.max(0, Math.min(3_600_000, Number(input.roundIntervalMs)))
        : 15_000,
      createdBy: leader.uid,
      createdAt: new Date().toISOString(),
    };

    return TournamentRepository.create(tournament);
  },

  /**
   * Leader can retune an event that has not finished. Start time, time
   * control and round count freeze once a round has been paired.
   */
  async update(tournamentId: string, input: Record<string, unknown>) {
    const tournament = await this.get(tournamentId);
    if (tournament.status === "cancelled") {
      throw new HttpError("A cancelled tournament cannot be edited.", 409);
    }
    if (tournament.status === "completed") {
      throw new HttpError("A finished tournament cannot be edited.", 409);
    }

    const paired = tournament.currentRound > 0;
    const next: Tournament = { ...tournament };

    if (input.name !== undefined) {
      const name = sanitizeString(String(input.name ?? ""), 80);
      if (!name) throw new HttpError("Tournament needs a name.", 400);
      next.name = name;
    }

    if (input.description !== undefined) {
      next.description = sanitizeString(String(input.description ?? ""), 400) || undefined;
    }

    if (input.startsAt !== undefined) {
      if (paired) {
        throw new HttpError("Start time is locked once a round has been paired.", 409);
      }
      const startsAt = String(input.startsAt ?? "");
      if (Number.isNaN(new Date(startsAt).getTime())) {
        throw new HttpError("Start time is not a valid date.", 400);
      }
      if (new Date(startsAt).getTime() < Date.now() - 60_000) {
        throw new HttpError("Start time has to be in the future.", 400);
      }
      next.startsAt = new Date(startsAt).toISOString();
      delete next.nextRoundAt;
    }

    if (input.initial !== undefined || input.increment !== undefined) {
      if (paired) {
        throw new HttpError("Time control is locked once a round has been paired.", 409);
      }
      const initial = Number(input.initial ?? next.timeControl.initial);
      const increment = Number(input.increment ?? next.timeControl.increment);
      if (!Number.isFinite(initial) || initial < 30_000 || initial > 5_400_000) {
        throw new HttpError("Base time must be between 30 seconds and 90 minutes.", 400);
      }
      if (!Number.isFinite(increment) || increment < 0 || increment > 60_000) {
        throw new HttpError("Increment must be between 0 and 60 seconds.", 400);
      }
      next.timeControl = { initial, increment };
    }

    if (input.totalRounds !== undefined) {
      if (paired) {
        throw new HttpError("The number of rounds is locked once pairing has started.", 409);
      }
      const totalRounds = Number(input.totalRounds);
      if (!Number.isInteger(totalRounds) || totalRounds < 1 || totalRounds > 15) {
        throw new HttpError("A Swiss event runs between 1 and 15 rounds.", 400);
      }
      next.totalRounds = totalRounds;
    }

    if (input.maxPlayers !== undefined) {
      const maxPlayers = Number(input.maxPlayers);
      if (!Number.isInteger(maxPlayers) || maxPlayers < 2 || maxPlayers > MAX_TOURNAMENT_PLAYERS) {
        throw new HttpError(`Player limit must be between 2 and ${MAX_TOURNAMENT_PLAYERS}.`, 400);
      }
      const joined = (await this.listPlayers(tournamentId)).length;
      if (maxPlayers < joined) {
        throw new HttpError(`At least ${joined} players have already joined.`, 400);
      }
      next.maxPlayers = maxPlayers;
    }

    if (input.roundIntervalMs !== undefined) {
      const roundIntervalMs = Number(input.roundIntervalMs);
      if (!Number.isFinite(roundIntervalMs)) {
        throw new HttpError("Round interval is not a valid number.", 400);
      }
      next.roundIntervalMs = Math.max(0, Math.min(3_600_000, roundIntervalMs));
    }

    return TournamentRepository.save(next);
  },

  /**
   * Approved team members enter themselves. A pending join request is not
   * enough — TeamService.requireMember rejects those with 403.
   */
  async join(profile: UserProfile, tournamentId: string) {
    const tournament = await this.getForMember(tournamentId, profile.uid);

    if (tournament.status === "cancelled") {
      throw new HttpError("This tournament was cancelled.", 409);
    }

    if (!canLateJoin(tournament)) {
      throw new HttpError(
        "Joining closed — more than half the rounds have already started.",
        409,
      );
    }

    const entries = await TournamentRepository.listEntries(tournamentId);
    const existing = entries.find((e) => e.userId === profile.uid);
    if (existing?.status === "joined") {
      throw new HttpError("You have already joined this tournament.", 409);
    }

    const active = entries.filter((e) => e.status === "joined");
    if (!existing && active.length >= tournament.maxPlayers) {
      throw new HttpError("This tournament is full.", 409);
    }

    const category = timeControlCategory(tournament.timeControl);

    const entry: TournamentEntry = {
      tournamentId,
      userId: profile.uid,
      username: profile.username,
      rating: profile.ratings?.[category] ?? DEFAULT_RATING,
      status: "joined",
      joinedAt: new Date().toISOString(),
      ...(profile.isBot ? { isBot: true } : {}),
    };

    const saved = await TournamentRepository.upsertEntry(entry);
    await this.maybeAdvance(tournamentId);
    if (!profile.isBot) {
      pingPush("join", () =>
        import("./PushService").then(({ PushService }) =>
          PushService.notifyAccountChange(
            profile.uid,
            `You're in ${tournament.name}. We'll ping you 5 minutes and 1 minute before it starts.`,
          ),
        ),
      );
    }
    return saved;
  },

  /**
   * Put current approved team members on the field, up to the seat cap.
   * The team leader is left off unless they join themselves.
   * Pending join requests and people who already joined or withdrew are left off.
   */
  async enrollTeam(tournamentId: string) {
    const tournament = await this.get(tournamentId);

    if (tournament.status === "cancelled") {
      throw new HttpError("This tournament was cancelled.", 409);
    }
    if (!canLateJoin(tournament)) {
      throw new HttpError(
        "Joining closed — more than half the rounds have already started.",
        409,
      );
    }

    const [team, members, entries] = await Promise.all([
      TeamService.get(tournament.teamId),
      TeamService.listMembersPublic(tournament.teamId),
      TournamentRepository.listEntries(tournamentId),
    ]);

    const skip = new Set(
      entries.filter((e) => e.status === "joined" || e.status === "withdrawn").map((e) => e.userId),
    );
    let seats = entries.filter((e) => e.status === "joined").length;
    const category = timeControlCategory(tournament.timeControl);
    let added = 0;
    let skippedFull = 0;
    const pending: TournamentEntry[] = [];

    for (const member of members) {
      if (!isApprovedMember(member)) continue;
      if (member.userId === team.leaderId || member.role === "leader") continue;
      if (skip.has(member.userId)) continue;
      if (seats >= tournament.maxPlayers) {
        skippedFull += 1;
        continue;
      }
      pending.push({
        tournamentId,
        userId: member.userId,
        username: member.username,
        rating: member.ratings?.[category] ?? DEFAULT_RATING,
        status: "joined",
        joinedAt: new Date().toISOString(),
        ...(member.isBot ? { isBot: true } : {}),
      });
      skip.add(member.userId);
      seats += 1;
      added += 1;
    }

    await Promise.all(pending.map((entry) => TournamentRepository.upsertEntry(entry)));
    await this.maybeAdvance(tournamentId);
    const enrolled = pending.filter((entry) => !entry.isBot).map((entry) => entry.userId);
    if (enrolled.length) {
      pingPush("enroll", () =>
        import("./PushService").then(({ PushService }) =>
          PushService.notifyEnrolled({
            tournamentId,
            name: tournament.name,
            userIds: enrolled,
          }),
        ),
      );
    }
    return { added, joined: seats, skippedFull };
  },

  async withdraw(profile: UserProfile, tournamentId: string) {
    const tournament = await this.getForMember(tournamentId, profile.uid);
    if (tournament.status === "cancelled") {
      throw new HttpError("This tournament was cancelled.", 409);
    }
    if (tournament.status !== "open") {
      throw new HttpError("You cannot withdraw once the first round is paired.", 409);
    }

    const entry = await TournamentRepository.getEntry(tournamentId, profile.uid);
    if (!entry) throw new HttpError("You have not joined this tournament.", 404);

    const saved = await TournamentRepository.upsertEntry({ ...entry, status: "withdrawn" });
    if (!profile.isBot) {
      pingPush("withdraw", () =>
        import("./PushService").then(({ PushService }) =>
          PushService.notifyLeftTournament({
            tournamentId,
            name: tournament.name,
            userId: profile.uid,
          }),
        ),
      );
    }
    return saved;
  },

  async listEntries(tournamentId: string) {
    return TournamentRepository.listEntries(tournamentId);
  },

  async listPlayers(tournamentId: string) {
    const entries = await TournamentRepository.listEntries(tournamentId);
    return entries.filter((e) => e.status === "joined");
  },

  /** True when this user is cleared to play live games in this tournament. */
  async isEntrant(tournamentId: string, userId: string) {
    const entry = await TournamentRepository.getEntry(tournamentId, userId);
    return entry?.status === "joined";
  },

  async listPairings(tournamentId: string) {
    return TournamentRepository.listPairings(tournamentId);
  },

  async findPairingForGame(gameId: string) {
    return TournamentRepository.getPairingByGameId(gameId);
  },

  async standings(tournamentId: string) {
    const { standings } = await this.boardState(tournamentId);
    return standings;
  },

  async boardState(tournamentId: string) {
    const [players, pairings] = await Promise.all([
      this.listPlayers(tournamentId),
      this.listPairings(tournamentId),
    ]);
    return {
      players,
      pairings,
      standings: computeStandings(toSwissPlayers(players), toSwissResults(pairings)),
    };
  },

  /**
   * Pairs the next Swiss round. Refuses to run ahead of results, because the
   * whole point of Swiss is that a round is built from the standings the
   * previous one produced.
   */
  async pairNextRound(tournamentId: string) {
    const tournament = await this.get(tournamentId);

    if (tournament.status === "cancelled") {
      throw new HttpError("This tournament was cancelled.", 409);
    }

    if (tournament.status === "completed") {
      throw new HttpError("This tournament has finished.", 409);
    }

    const nextRound = tournament.currentRound + 1;
    if (nextRound === 1 && !tournamentHasStarted(tournament)) {
      throw new HttpError(
        `The tournament starts at ${new Date(tournament.startsAt).toLocaleString("en-IN")}. Pairing opens then.`,
        409,
      );
    }

    const players = await this.listPlayers(tournamentId);
    if (players.length < 2) {
      throw new HttpError("At least two players must join first.", 400);
    }

    const existing = await this.listPairings(tournamentId);
    const already = existing.filter((p) => p.round === tournament.currentRound + 1);
    if (already.length > 0) {
      if (tournament.currentRound < nextRound) {
        await TournamentRepository.updateRound(tournamentId, nextRound, "in_progress");
      }
      return already;
    }

    const previousRound = tournament.currentRound;

    if (previousRound > 0 && !isRoundComplete(toSwissResults(existing), previousRound)) {
      throw new HttpError(
        `Round ${previousRound} still has games in progress.`,
        409,
      );
    }

    const round = nextRound;
    if (round > tournament.totalRounds) {
      throw new HttpError("Every round has already been played.", 409);
    }

    const { pairings, bye } = pairRound(
      toSwissPlayers(players),
      toSwissResults(existing),
    );

    const pairedAt = new Date().toISOString();
    const records: TournamentPairing[] = pairings.map((p) => ({
      tournamentId,
      round,
      boardNumber: p.boardNumber,
      whiteUserId: p.white.userId,
      whiteUsername: p.white.username,
      blackUserId: p.black.userId,
      blackUsername: p.black.username,
      gameId: `game_${tournamentId}_${round}_${p.boardNumber}`,
      timeControl: tournament.timeControl,
      pairedAt,
    }));

    if (bye) {
      records.push({
        tournamentId,
        round,
        // Board 0 keeps the bye out of the numbered boards.
        boardNumber: 0,
        whiteUserId: bye.userId,
        whiteUsername: bye.username,
        blackUserId: "",
        blackUsername: "",
        timeControl: tournament.timeControl,
        bye: true,
        result: "white",
      });
    }

    await TournamentRepository.savePairings(records);
    await TournamentRepository.updateRound(tournamentId, round, "in_progress");

    const gameIds = records
      .map((r) => r.gameId)
      .filter((id): id is string => Boolean(id));
    wakeLiveGames(gameIds);

    await import("./PushService")
      .then(({ PushService }) => PushService.notifyBoardReady(tournament, records))
      .catch((err) => console.error("[push] board ready", err));

    return records;
  },

  /** Closes the event once the final round is done. */
  async finish(tournamentId: string) {
    const tournament = await this.get(tournamentId);
    if (tournament.status === "cancelled") {
      throw new HttpError("This tournament was cancelled.", 409);
    }
    if (tournament.status === "completed") {
      return this.standings(tournamentId);
    }
    const pairings = await this.listPairings(tournamentId);

    if (!isRoundComplete(toSwissResults(pairings), tournament.currentRound)) {
      throw new HttpError("The current round is still being played.", 409);
    }

    await TournamentRepository.updateStatus(tournamentId, "completed");
    const humans = (await this.listPlayers(tournamentId))
      .filter((entry) => !entry.isBot)
      .map((entry) => entry.userId);
    pingPush("tournament finished", () =>
      import("./PushService").then(({ PushService }) =>
        PushService.notifyTournamentFinished({
          tournamentId,
          name: tournament.name,
          userIds: humans,
        }),
      ),
    );
    return this.standings(tournamentId);
  },

  /** Leader can cancel before completion. Open events with no rounds simply close. */
  async cancel(tournamentId: string) {
    const tournament = await this.get(tournamentId);
    if (tournament.status === "completed") {
      throw new HttpError("A finished tournament cannot be cancelled.", 409);
    }
    if (tournament.status === "cancelled") {
      return tournament;
    }

    const humans = (await this.listPlayers(tournamentId))
      .filter((entry) => !entry.isBot)
      .map((entry) => entry.userId);
    await TournamentRepository.updateStatus(tournamentId, "cancelled");
    pingPush("tournament cancelled", () =>
      import("./PushService").then(({ PushService }) =>
        PushService.notifyTournamentCancelled({
          tournamentId,
          name: tournament.name,
          userIds: humans,
        }),
      ),
    );
    return { ...tournament, status: "cancelled" as const };
  },

  /** Wipes the event, its field, pairings, and live boards. */
  async delete(tournamentId: string, profile: UserProfile) {
    const tournament = await this.get(tournamentId);
    await TeamService.requireLeader(tournament.teamId, profile);
    await TournamentRepository.delete(tournamentId);
    return tournament;
  },

  async deleteAllForTeam(teamId: string) {
    const tournaments = await this.listForTeam(teamId);
    await Promise.all(tournaments.map((t) => TournamentRepository.delete(t.tournamentId)));
  },

  async myEntries(userId: string) {
    return TournamentRepository.listEntriesForUser(userId);
  },

  /**
   * Lichess-style clock: start pairing at start time, then wait
   * `roundIntervalMs` after a round completes before the next one.
   * Interval 0 = leader pairs by hand. Safe to call on every page load.
   */
  async maybeAdvance(tournamentId: string) {
    const tournament = await this.get(tournamentId);
    if (tournament.status === "cancelled" || tournament.status === "completed") {
      return tournament;
    }

    const now = Date.now();
    const players = await this.listPlayers(tournamentId);
    let pairings = await this.listPairings(tournamentId);
    if (await expireUnstartedPairings(tournament, pairings, now)) {
      pairings = await this.listPairings(tournamentId);
    }

    const interval = roundIntervalMsOf(tournament);
    // Manual mode (interval 0): still auto-pair round 1 at start time so the
    // leader does not have to click anything for the opening round.  Rounds 2+
    // still require a manual "Pair next round" action.
    if (interval === 0 && tournament.currentRound > 0) {
      return this.get(tournamentId);
    }

    const started = tournamentHasStarted(tournament);

    const scheduleOrPair = async (readyAt: number) => {
      if (now < readyAt) {
        if (!tournament.nextRoundAt) {
          await TournamentRepository.setNextRoundAt(tournamentId, new Date(readyAt).toISOString());
        }
        return this.get(tournamentId);
      }
      try {
        await this.pairNextRound(tournamentId);
      } catch (err) {
        if (!(err instanceof HttpError && (err.status === 400 || err.status === 409))) {
          console.error("[tournament] pairNextRound", tournamentId, err);
        }
      }
      return this.get(tournamentId);
    };

    if (tournament.currentRound === 0) {
      if (!started || players.length < 2) return tournament;
      return scheduleOrPair(new Date(tournament.startsAt).getTime());
    }

    if (!isRoundComplete(toSwissResults(pairings), tournament.currentRound)) {
      if (tournament.nextRoundAt) {
        await TournamentRepository.setNextRoundAt(tournamentId, null);
      }
      return tournament;
    }

    if (tournament.currentRound >= tournament.totalRounds) {
      try {
        await this.finish(tournamentId);
      } catch {
        /* still finishing */
      }
      return this.get(tournamentId);
    }

    const due = tournament.nextRoundAt
      ? new Date(tournament.nextRoundAt).getTime()
      : now + interval;
    if (!tournament.nextRoundAt) {
      await TournamentRepository.setNextRoundAt(tournamentId, new Date(due).toISOString());
      if (now < due) return this.get(tournamentId);
    }
    return scheduleOrPair(due);
  },
};
