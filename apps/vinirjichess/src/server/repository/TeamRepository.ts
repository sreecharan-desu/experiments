import { DynamoService } from "../aws/dynamoService";
import type { Team, TeamMember, TeamMemberStatus } from "../types/Team";

const TEAMS_TABLE = process.env.DDB_TEAMS_TABLE || "Teams";
const MEMBERS_TABLE = process.env.DDB_TEAM_MEMBERS_TABLE || "TeamMembers";

export const TeamRepository = {
  async create(team: Team) {
    await DynamoService.putItemIfNotExists(TEAMS_TABLE, team, "teamId");
    return team;
  },

  async get(teamId: string) {
    return DynamoService.getItem<Team>(TEAMS_TABLE, { teamId });
  },

  async findByInviteCode(inviteCode: string): Promise<Team | null> {
    const [team] = await DynamoService.query<Team>(
      TEAMS_TABLE,
      "InviteCodeIndex",
      "inviteCode = :c",
      { ":c": inviteCode },
    );
    return team ?? null;
  },

  async setInviteCode(teamId: string, inviteCode: string) {
    await DynamoService.updateItem(
      TEAMS_TABLE,
      { teamId },
      "SET inviteCode = :c",
      { ":c": inviteCode },
    );
  },

  async addMember(member: TeamMember) {
    await DynamoService.putItem(MEMBERS_TABLE, member);
    return member;
  },

  async getMember(teamId: string, userId: string) {
    return DynamoService.getItem<TeamMember>(MEMBERS_TABLE, { teamId, userId });
  },

  async removeMember(teamId: string, userId: string) {
    await DynamoService.deleteItem(MEMBERS_TABLE, { teamId, userId });
  },

  async listMembers(teamId: string): Promise<TeamMember[]> {
    const members = await DynamoService.queryTable<TeamMember>(
      MEMBERS_TABLE,
      "teamId = :t",
      { ":t": teamId },
    );
    // Leader first, then longest-standing members.
    return members.sort((a, b) => {
      if (a.role !== b.role) return a.role === "leader" ? -1 : 1;
      return a.joinedAt.localeCompare(b.joinedAt);
    });
  },

  async listTeamsForUser(userId: string): Promise<TeamMember[]> {
    return DynamoService.query<TeamMember>(
      MEMBERS_TABLE,
      "UserTeamsIndex",
      "userId = :u",
      { ":u": userId },
    );
  },

  async getMany(teamIds: string[]): Promise<Team[]> {
    const found = await Promise.all(teamIds.map((id) => this.get(id)));
    return found.filter((t): t is Team => Boolean(t));
  },

  async setMemberStatus(teamId: string, userId: string, status: TeamMemberStatus) {
    await DynamoService.updateItem(
      MEMBERS_TABLE,
      { teamId, userId },
      "SET #s = :s",
      { ":s": status },
      { "#s": "status" },
    );
  },

  async setMemberUsername(teamId: string, userId: string, username: string) {
    await DynamoService.updateItem(
      MEMBERS_TABLE,
      { teamId, userId },
      "SET username = :u",
      { ":u": username },
    );
  },

  async setLeaderUsername(teamId: string, username: string) {
    await DynamoService.updateItem(
      TEAMS_TABLE,
      { teamId },
      "SET leaderUsername = :u",
      { ":u": username },
    );
  },

  async delete(teamId: string) {
    await DynamoService.deleteItem(TEAMS_TABLE, { teamId });
  },
};

export const TEAM_TABLES = { TEAMS_TABLE, MEMBERS_TABLE };
