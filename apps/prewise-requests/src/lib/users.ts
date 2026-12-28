import type { User } from "./domain/types";

/**
 * Seeded users. The PRD defines users only by id and role, so there is no
 * sign-up or password flow: the client picks a user and sends its id in
 * the `x-user-id` header.
 */
export const USERS: readonly User[] = [
  { id: "u-creator-1", name: "Asha (Creator)", role: "Creator" },
  { id: "u-creator-2", name: "Ravi (Creator)", role: "Creator" },
  { id: "u-reviewer-1", name: "Meera (Reviewer)", role: "Reviewer" },
];

export function findUser(id: string | null | undefined): User | undefined {
  return USERS.find((u) => u.id === id);
}
