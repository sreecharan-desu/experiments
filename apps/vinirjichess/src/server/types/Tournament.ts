export type TournamentStatus = "open" | "in_progress" | "completed" | "cancelled";

/**
 * Members of the owning team may enter; the roster is not the field until
 * someone joins (or the leader adds the team).
 */
export type EntryStatus = "joined" | "withdrawn";

export interface Tournament {
  tournamentId: string;
  /** Tournaments only exist inside a team and are never listed publicly. */
  teamId: string;
  name: string;
  description?: string;
  /** ISO timestamp for when play begins. */
  startsAt: string;
  status: TournamentStatus;
  /** Base time in milliseconds plus per-move increment in milliseconds. */
  timeControl: { initial: number; increment: number };
  /** Swiss is played over a fixed number of rounds agreed up front. */
  totalRounds: number;
  /** 0 until the first round is paired. */
  currentRound: number;
  maxPlayers: number;
  /**
   * Pause after a round finishes before the next pairing. 0 means the leader
   * pairs by hand (Lichess "manual"). Default 15s is the Lichess-style auto wait.
   */
  roundIntervalMs?: number;
  /** When set, the next round (or first pairing) is due at this instant. */
  nextRoundAt?: string;
  createdBy: string;
  createdAt: string;
}

/** True once the scheduled start time has passed. */
export function tournamentHasStarted(
  tournament: Pick<Tournament, "startsAt">,
  now = Date.now(),
) {
  return now >= new Date(tournament.startsAt).getTime();
}

/** Join is open until more than half the rounds have started. */
export function canLateJoin(tournament: Tournament) {
  if (tournament.status === "cancelled" || tournament.status === "completed") {
    return false;
  }
  return tournament.currentRound < tournament.totalRounds / 2;
}

/** Team members may enter until late join closes. Pairing still waits for startsAt. */
export function canJoinField(tournament: Tournament) {
  return canLateJoin(tournament);
}

export function joinOpensLabel(tournament: Pick<Tournament, "startsAt">) {
  return new Date(tournament.startsAt).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function roundIntervalMsOf(tournament: Pick<Tournament, "roundIntervalMs">) {
  return tournament.roundIntervalMs ?? 15_000;
}

export interface TournamentEntry {
  tournamentId: string;
  /** Sort key on the entries table. */
  userId: string;
  username: string;
  /** Snapshot taken at join time so pairings are stable mid-event. */
  rating: number;
  /** Copied from the profile so the live server can sit engine seats. */
  isBot?: boolean;
  status: EntryStatus;
  joinedAt: string;
}

export interface TournamentPairing {
  tournamentId: string;
  round: number;
  boardNumber: number;
  whiteUserId: string;
  whiteUsername: string;
  blackUserId: string;
  blackUsername: string;
  /**
   * Absent on a bye. It must stay absent rather than empty, because gameId is
   * an index key and DynamoDB rejects empty strings there.
   */
  gameId?: string;
  /** Copied from the tournament so the live server can start a game standalone. */
  timeControl: { initial: number; increment: number };
  result?: "white" | "black" | "draw";
  /** When this pairing was created. Used to abandon boards nobody ever opened. */
  pairedAt?: string;
  /** Set when both players sit so a long live game is not treated as abandoned. */
  startedAt?: string;
  /**
   * A bye is recorded as a pairing with only a white player, already resolved.
   * It is worth a full point and is never played.
   */
  bye?: boolean;
}

export function timeControlLabel(tc: { initial: number; increment: number }) {
  const minutes = Math.round(tc.initial / 60_000);
  const inc = Math.round(tc.increment / 1000);
  return inc > 0 ? `${minutes} | ${inc}` : `${minutes} min`;
}

/** Matches the buckets used by the rating system. */
export function timeControlCategory(tc: { initial: number; increment: number }) {
  const estimate = tc.initial + tc.increment * 40;
  if (estimate < 3 * 60_000) return "bullet" as const;
  if (estimate < 10 * 60_000) return "blitz" as const;
  if (estimate < 30 * 60_000) return "rapid" as const;
  return "classical" as const;
}

/** Lichess-style default: enough rounds to separate the field without dragging. */
export function suggestedRounds(playerCount: number) {
  if (playerCount < 4) return 3;
  return Math.min(9, Math.max(3, Math.ceil(Math.log2(playerCount)) + 1));
}
