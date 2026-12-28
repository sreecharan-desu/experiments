import { TeamRepository } from "./repository/TeamRepository";
import { TournamentRepository } from "./repository/TournamentRepository";
import { DynamoUserRepository } from "./repository/DynamoUserRepository";
import { TeamService } from "./services/TeamService";

const users = new DynamoUserRepository();

export type ReviewableGame = {
  white?: { id?: string } | null;
  black?: { id?: string } | null;
  tournamentId?: string;
};

/** Player, site admin, or leader of a team that either player belongs to. */
export async function canReviewGame(uid: string, game: ReviewableGame): Promise<boolean> {
  const whiteId = game.white?.id;
  const blackId = game.black?.id;
  if (whiteId === uid || blackId === uid) return true;

  const profile = await users.getUserByUid(uid);
  if (!profile) return false;
  if ((profile.role ?? "student") === "admin") return true;

  if (game.tournamentId) {
    const tournament = await TournamentRepository.get(game.tournamentId);
    if (tournament && (await TeamService.isLeader(tournament.teamId, profile))) return true;
  }

  const memberships = await TeamRepository.listTeamsForUser(uid);
  const teams = await TeamRepository.getMany(memberships.map((m) => m.teamId));
  const leading = teams.filter((team) => team.leaderId === uid);
  for (const team of leading) {
    for (const playerId of [whiteId, blackId]) {
      if (!playerId) continue;
      const member = await TeamRepository.getMember(team.teamId, playerId);
      if (member) return true;
    }
  }
  return false;
}

/** Engine scoring is only for the two players or a site admin — not guests or visitors. */
export async function canScoreGame(uid: string, game: ReviewableGame): Promise<boolean> {
  const whiteId = game.white?.id;
  const blackId = game.black?.id;
  if (whiteId === uid || blackId === uid) return true;
  const profile = await users.getUserByUid(uid);
  return (profile?.role ?? "student") === "admin";
}
