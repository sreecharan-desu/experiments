import { DynamoService } from "../aws/dynamoService";
import type {
  Tournament,
  TournamentEntry,
  TournamentPairing,
} from "../types/Tournament";

const TOURNAMENTS_TABLE = process.env.DDB_TOURNAMENTS_TABLE || "Tournaments";
const ENTRIES_TABLE = process.env.DDB_TOURNAMENT_ENTRIES_TABLE || "TournamentEntries";
const PAIRINGS_TABLE = process.env.DDB_TOURNAMENT_PAIRINGS_TABLE || "TournamentPairings";

export const TournamentRepository = {
  async create(tournament: Tournament) {
    await DynamoService.putItemIfNotExists(TOURNAMENTS_TABLE, tournament, "tournamentId");
    return tournament;
  },

  async get(tournamentId: string) {
    return DynamoService.getItem<Tournament>(TOURNAMENTS_TABLE, { tournamentId });
  },

  async listAll(): Promise<Tournament[]> {
    return DynamoService.scanAll<Tournament>(TOURNAMENTS_TABLE);
  },

  async listActive() {
    return DynamoService.scan<Tournament>(TOURNAMENTS_TABLE, {
      expression: "#s = :open OR #s = :live",
      names: { "#s": "status" },
      values: { ":open": "open", ":live": "in_progress" },
    });
  },

  /** Tournaments are only ever listed within the team that owns them. */
  async listForTeam(teamId: string): Promise<Tournament[]> {
    const all = await DynamoService.query<Tournament>(
      TOURNAMENTS_TABLE,
      "TeamTournamentsIndex",
      "teamId = :t",
      { ":t": teamId },
    );
    return all.sort(
      (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
    );
  },

  async save(tournament: Tournament) {
    await DynamoService.putItem(TOURNAMENTS_TABLE, tournament);
    return tournament;
  },

  async updateStatus(tournamentId: string, status: Tournament["status"]) {
    await DynamoService.updateItem(
      TOURNAMENTS_TABLE,
      { tournamentId },
      "SET #s = :s",
      { ":s": status },
      { "#s": "status" },
    );
  },

  async updateRound(
    tournamentId: string,
    currentRound: number,
    status: Tournament["status"],
  ) {
    await DynamoService.updateItem(
      TOURNAMENTS_TABLE,
      { tournamentId },
      "SET currentRound = :r, #s = :s REMOVE nextRoundAt",
      { ":r": currentRound, ":s": status },
      { "#s": "status" },
    );
  },

  async setNextRoundAt(tournamentId: string, nextRoundAt: string | null) {
    if (nextRoundAt) {
      await DynamoService.updateItem(
        TOURNAMENTS_TABLE,
        { tournamentId },
        "SET nextRoundAt = :t",
        { ":t": nextRoundAt },
      );
      return;
    }
    await DynamoService.updateItem(
      TOURNAMENTS_TABLE,
      { tournamentId },
      "REMOVE nextRoundAt",
      {},
    );
  },

  async upsertEntry(entry: TournamentEntry) {
    await DynamoService.putItem(ENTRIES_TABLE, entry);
    return entry;
  },

  async getEntry(tournamentId: string, userId: string) {
    return DynamoService.getItem<TournamentEntry>(ENTRIES_TABLE, { tournamentId, userId });
  },

  async listEntries(tournamentId: string): Promise<TournamentEntry[]> {
    return DynamoService.queryTable<TournamentEntry>(
      ENTRIES_TABLE,
      "tournamentId = :t",
      { ":t": tournamentId },
    );
  },

  async listEntriesForUser(userId: string): Promise<TournamentEntry[]> {
    return DynamoService.query<TournamentEntry>(
      ENTRIES_TABLE,
      "UserEntriesIndex",
      "userId = :u",
      { ":u": userId },
    );
  },

  async savePairings(pairings: TournamentPairing[]) {
    await Promise.all(
      pairings.map((p) =>
        DynamoService.putItem(PAIRINGS_TABLE, {
          ...p,
          pairingId: `${p.tournamentId}#${p.round}#${p.boardNumber}`,
        }),
      ),
    );
  },

  async listPairings(tournamentId: string): Promise<TournamentPairing[]> {
    const all = await DynamoService.query<TournamentPairing>(
      PAIRINGS_TABLE,
      "TournamentPairingsIndex",
      "tournamentId = :t",
      { ":t": tournamentId },
    );
    return all.sort((a, b) => a.round - b.round || a.boardNumber - b.boardNumber);
  },

  async deletePairings(tournamentId: string) {
    const pairings = await this.listPairings(tournamentId);
    const GAMES_TABLE = process.env.DDB_GAMES_TABLE || "Games";
    await Promise.all(
      pairings.flatMap((p) => {
        const ops = [
          DynamoService.deleteItem(PAIRINGS_TABLE, {
            pairingId: `${p.tournamentId}#${p.round}#${p.boardNumber}`,
          }),
        ];
        if (p.gameId) {
          ops.push(DynamoService.deleteItem(GAMES_TABLE, { gameId: p.gameId }));
        }
        return ops;
      }),
    );
  },

  async deleteEntries(tournamentId: string) {
    const entries = await this.listEntries(tournamentId);
    await Promise.all(
      entries.map((e) =>
        DynamoService.deleteItem(ENTRIES_TABLE, {
          tournamentId: e.tournamentId,
          userId: e.userId,
        }),
      ),
    );
  },

  async delete(tournamentId: string) {
    await this.deletePairings(tournamentId);
    await this.deleteEntries(tournamentId);
    await DynamoService.deleteItem(TOURNAMENTS_TABLE, { tournamentId });
  },

  async getPairingByGameId(gameId: string): Promise<TournamentPairing | null> {
    const [found] = await DynamoService.query<TournamentPairing>(
      PAIRINGS_TABLE,
      "GamePairingIndex",
      "gameId = :g",
      { ":g": gameId },
    );
    return found ?? null;
  },

  async setPairingResult(
    tournamentId: string,
    round: number,
    boardNumber: number,
    result: "white" | "black" | "draw",
  ) {
    await DynamoService.updateItem(
      PAIRINGS_TABLE,
      { pairingId: `${tournamentId}#${round}#${boardNumber}` },
      "SET #r = :r",
      { ":r": result },
      { "#r": "result" },
    );
  },
};

export const TOURNAMENT_TABLES = {
  TOURNAMENTS_TABLE,
  ENTRIES_TABLE,
  PAIRINGS_TABLE,
};
