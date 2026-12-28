import { randomUUID, randomInt } from "crypto";
import { TeamRepository } from "../repository/TeamRepository";
import { DynamoUserRepository } from "../repository/DynamoUserRepository";
import { HttpError } from "../httpError";
import {
  PENDING_MEMBER_MESSAGE,
  isApprovedMember,
  isPendingMember,
  type Team,
  type TeamMember,
  type TeamMemberPublic,
  type TeamPreview,
} from "../types/Team";
import type { UserProfile } from "../types/User";
import { sanitizeString } from "@/lib/validation";
import { DEFAULT_RATING } from "@/lib/constants";
import { createTtlCache } from "../ttlCache";
import { resolvePlayerPhoto } from "../playerPhotos";
import { notifyTeamRealtime } from "@/lib/notifyTeamRealtime";

const users = new DynamoUserRepository();
const FALLBACK_RATINGS = {
  bullet: DEFAULT_RATING,
  blitz: DEFAULT_RATING,
  rapid: DEFAULT_RATING,
  classical: DEFAULT_RATING,
};
const membersPublicCache = createTtlCache<TeamMemberPublic[]>(20_000);

/**
 * Unambiguous alphabet: no O/0, I/1 or similar, because these codes get read
 * aloud and typed by hand from a shared link.
 */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

function generateInviteCode() {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

/** Retries on the vanishingly rare chance of a collision. */
async function uniqueInviteCode() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = generateInviteCode();
    if (!(await TeamRepository.findByInviteCode(code))) return code;
  }
  throw new HttpError("Could not generate an invite code. Please try again.", 500);
}

async function toPublicMembers(members: TeamMember[]): Promise<TeamMemberPublic[]> {
  const profiles = await Promise.all(members.map((m) => users.getUserByUid(m.userId)));
  return Promise.all(
    members.map(async (m, i) => {
      const profile = profiles[i];
      return {
        ...m,
        username: profile?.username || m.username,
        name: profile?.name || m.username,
        photoURL: await resolvePlayerPhoto({
          uid: m.userId,
          username: profile?.username || m.username,
          stored: profile?.photoURL,
        }),
        ratings: profile?.ratings ?? FALLBACK_RATINGS,
        isBot: Boolean(profile?.isBot),
      };
    }),
  );
}

export function normaliseInviteCode(raw: string) {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export const TeamService = {
  async create(leader: UserProfile, input: Record<string, unknown>): Promise<Team> {
    const name = sanitizeString(String(input.name ?? ""), 60);
    if (!name) throw new HttpError("Your team needs a name.", 400);

    const team: Team = {
      teamId: `team_${randomUUID()}`,
      name,
      description: sanitizeString(String(input.description ?? ""), 300) || undefined,
      leaderId: leader.uid,
      leaderUsername: leader.username,
      inviteCode: await uniqueInviteCode(),
      createdAt: new Date().toISOString(),
    };

    await TeamRepository.create(team);

    await TeamRepository.addMember({
      teamId: team.teamId,
      userId: leader.uid,
      username: leader.username,
      role: "leader",
      status: "approved",
      joinedAt: team.createdAt,
    });

    return team;
  },

  async get(teamId: string): Promise<Team> {
    const team = await TeamRepository.get(teamId);
    if (!team) throw new HttpError("Team not found.", 404);
    return team;
  },

  /** Any TeamMembers row, including a join request that is still waiting. */
  async loadMembership(teamId: string, userId: string): Promise<TeamMember> {
    const member = await TeamRepository.getMember(teamId, userId);
    if (!member) throw new HttpError("This team is private.", 404);
    return member;
  },

  /**
   * Approved membership only. Pending requests get 403 so the UI can say
   * "waiting for your coach"; strangers still get 404 so a private team
   * does not confirm it exists.
   */
  async requireMember(teamId: string, userId: string): Promise<TeamMember> {
    const member = await this.loadMembership(teamId, userId);
    if (!isApprovedMember(member)) {
      throw new HttpError(PENDING_MEMBER_MESSAGE, 403);
    }
    return member;
  },

  async requireLeader(teamId: string, profile: UserProfile): Promise<Team> {
    const team = await this.get(teamId);
    const isLeader = team.leaderId === profile.uid;
    const isAdmin = (profile.role ?? "student") === "admin";
    if (!isLeader && !isAdmin) {
      throw new HttpError("Only the team leader can do that.", 403);
    }
    return team;
  },

  async isLeader(teamId: string, profile: UserProfile) {
    const team = await TeamRepository.get(teamId);
    if (!team) return false;
    return team.leaderId === profile.uid || (profile.role ?? "student") === "admin";
  },

  async listMembers(teamId: string) {
    return TeamRepository.listMembers(teamId);
  },

  async listMembersPublic(teamId: string): Promise<TeamMemberPublic[]> {
    const cached = membersPublicCache.get(teamId);
    if (cached) return cached;
    const members = (await TeamRepository.listMembers(teamId)).filter(isApprovedMember);
    const publicMembers = await toPublicMembers(members);
    membersPublicCache.set(teamId, publicMembers);
    return publicMembers;
  },

  async listPendingMembersPublic(teamId: string): Promise<TeamMemberPublic[]> {
    const members = (await TeamRepository.listMembers(teamId)).filter(isPendingMember);
    return toPublicMembers(members);
  },

  /** Every team the user belongs to or has asked to join, with their role in each. */
  async listForUser(userId: string) {
    const memberships = await TeamRepository.listTeamsForUser(userId);
    const teams = await TeamRepository.getMany(memberships.map((m) => m.teamId));
    const membershipByTeam = new Map(memberships.map((m) => [m.teamId, m]));

    const rows = await Promise.all(
      teams.map(async (team) => {
        const membership = membershipByTeam.get(team.teamId);
        const waiting = isPendingMember(membership);
        const members = waiting ? [] : await this.listMembersPublic(team.teamId);
        const memberCount = waiting
          ? (await TeamRepository.listMembers(team.teamId)).filter(isApprovedMember).length
          : members.length;
        const pendingCount =
          membership?.role === "leader"
            ? (await TeamRepository.listMembers(team.teamId)).filter(isPendingMember).length
            : 0;
        return {
          team,
          role: membership?.role ?? "member",
          members,
          memberCount,
          pending: waiting,
          pendingCount,
        };
      }),
    );

    return rows.sort((a, b) => a.team.name.localeCompare(b.team.name));
  },

  /** Shown on the invite landing page before someone commits to joining. */
  async previewByInviteCode(rawCode: string): Promise<TeamPreview> {
    const code = normaliseInviteCode(rawCode);
    if (!code) throw new HttpError("That invite link is not valid.", 400);

    const team = await TeamRepository.findByInviteCode(code);
    if (!team) throw new HttpError("That invite link is no longer valid.", 404);

    const members = await TeamRepository.listMembers(team.teamId);
    return {
      teamId: team.teamId,
      name: team.name,
      description: team.description,
      leaderUsername: team.leaderUsername,
      memberCount: members.filter(isApprovedMember).length,
    };
  },

  /**
   * Using an invite code files a join request. The coach still has to approve
   * it. `{ approved: true }` is only for local seed scripts so bots can play.
   */
  async joinByInviteCode(
    profile: UserProfile,
    rawCode: string,
    options?: { approved?: boolean },
  ) {
    const code = normaliseInviteCode(rawCode);
    if (!code) throw new HttpError("That invite link is not valid.", 400);

    const team = await TeamRepository.findByInviteCode(code);
    if (!team) throw new HttpError("That invite link is no longer valid.", 404);

    const existing = await TeamRepository.getMember(team.teamId, profile.uid);
    if (existing) {
      if (options?.approved && isPendingMember(existing)) {
        await TeamRepository.setMemberStatus(team.teamId, profile.uid, "approved");
        membersPublicCache.delete(team.teamId);
        notifyTeamRealtime(team.teamId, "roster");
        membersPublicCache.delete(team.teamId);
        return {
          team,
          member: { ...existing, status: "approved" as const },
          alreadyMember: true,
          alreadyPending: false,
        };
      }
      const pending = isPendingMember(existing);
      return {
        team,
        member: existing,
        alreadyMember: !pending,
        alreadyPending: pending,
      };
    }

    const member = await TeamRepository.addMember({
      teamId: team.teamId,
      userId: profile.uid,
      username: profile.username,
      role: "member",
      status: options?.approved ? "approved" : "pending",
      joinedAt: new Date().toISOString(),
    });
    membersPublicCache.delete(team.teamId);

    return {
      team,
      member,
      alreadyMember: Boolean(options?.approved),
      alreadyPending: false,
    };
  },

  async approveMember(teamId: string, profile: UserProfile, userId: string) {
    await this.requireLeader(teamId, profile);

    const member = await TeamRepository.getMember(teamId, userId);
    if (!member) throw new HttpError("There is no join request from that person.", 404);

    if (isApprovedMember(member)) {
      return { member, alreadyApproved: true };
    }

    await TeamRepository.setMemberStatus(teamId, userId, "approved");
    membersPublicCache.delete(teamId);
    notifyTeamRealtime(teamId, "roster");
    return { member: { ...member, status: "approved" as const }, alreadyApproved: false };
  },

  /** Invalidates every link already shared. */
  async rotateInviteCode(teamId: string, profile: UserProfile) {
    await this.requireLeader(teamId, profile);
    const inviteCode = await uniqueInviteCode();
    await TeamRepository.setInviteCode(teamId, inviteCode);
    return inviteCode;
  },

  async removeMember(teamId: string, profile: UserProfile, userId: string) {
    const team = await this.get(teamId);

    if (userId === team.leaderId) {
      throw new HttpError("The team leader cannot be removed.", 400);
    }

    // A leader may remove anyone; everyone else may only remove themselves.
    const isLeader =
      team.leaderId === profile.uid || (profile.role ?? "student") === "admin";
    if (!isLeader && userId !== profile.uid) {
      throw new HttpError("You can only leave a team yourself.", 403);
    }

    const member = await TeamRepository.getMember(teamId, userId);
    if (!member) throw new HttpError("That person is not in this team.", 404);

    await TeamRepository.removeMember(teamId, userId);
    membersPublicCache.delete(teamId);
    notifyTeamRealtime(teamId, "roster");
    return member;
  },

  /**
   * Leader (or site admin) removes the team, everyone on it, and every
   * tournament that belonged to it.
   */
  async delete(teamId: string, profile: UserProfile) {
    await this.requireLeader(teamId, profile);
    const { TournamentService } = await import("./TournamentService");
    await TournamentService.deleteAllForTeam(teamId);

    const members = await TeamRepository.listMembers(teamId);
    await Promise.all(members.map((m) => TeamRepository.removeMember(teamId, m.userId)));
    await TeamRepository.delete(teamId);
    membersPublicCache.delete(teamId);
  },

  /** Keep roster and invite cards in sync when someone changes their handle. */
  async syncUsername(userId: string, username: string) {
    const memberships = await TeamRepository.listTeamsForUser(userId);
    await Promise.all(
      memberships.map(async (member) => {
        await TeamRepository.setMemberUsername(member.teamId, userId, username);
        membersPublicCache.delete(member.teamId);
        if (member.role === "leader") {
          await TeamRepository.setLeaderUsername(member.teamId, username);
        }
      }),
    );
  },
};
