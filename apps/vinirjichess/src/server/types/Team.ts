export type TeamRole = "leader" | "member";
export type TeamMemberStatus = "pending" | "approved";

/**
 * Shown when someone has used an invite code but the coach has not accepted
 * them yet. Keep this string stable — clients match it to show a waiting state.
 */
export const PENDING_MEMBER_MESSAGE =
  "Your coach still needs to approve you before you can see this team or join its tournaments.";

/**
 * A coaching group. The invite code sends a join request; the coach must
 * approve it before that person is on the team or can enter its tournaments.
 */
export interface Team {
  teamId: string;
  name: string;
  description?: string;
  leaderId: string;
  leaderUsername: string;
  /**
   * The secret in the join link. Rotating it invalidates every link already
   * shared, which is the only way to revoke access short of removing members.
   */
  inviteCode: string;
  createdAt: string;
}

export interface TeamMember {
  teamId: string;
  userId: string;
  username: string;
  role: TeamRole;
  joinedAt: string;
  /**
   * Missing on rows written before join requests existed — treat those as approved.
   */
  status?: TeamMemberStatus;
}

/** Leaders and anyone not explicitly pending. Legacy rows without status count. */
export function isApprovedMember(member: TeamMember | null | undefined): boolean {
  if (!member) return false;
  if (member.role === "leader") return true;
  return member.status !== "pending";
}

export function isPendingMember(member: TeamMember | null | undefined): boolean {
  return Boolean(member && member.role !== "leader" && member.status === "pending");
}

/** Membership plus the live profile fields the roster UI needs. */
export interface TeamMemberPublic extends TeamMember {
  name: string;
  photoURL?: string;
  ratings: {
    bullet: number;
    blitz: number;
    rapid: number;
    classical: number;
  };
  isBot?: boolean;
}

/** What the invite landing page may show before someone commits to joining. */
export interface TeamPreview {
  teamId: string;
  name: string;
  description?: string;
  leaderUsername: string;
  memberCount: number;
}
