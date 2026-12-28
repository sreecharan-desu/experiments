import { AppError } from "./errors";
import type { Action, RequestRecord, Role, Status, User } from "./types";

interface TransitionRule {
  from: readonly Status[];
  to: Status;
  role: Role;
  /** The actor must be the request's creator. */
  ownerOnly: boolean;
}

/**
 * The whole workflow in one table. Every status change in the app goes
 * through `assertTransition`, so this is the single source of truth.
 *
 *   Draft ──submit──▶ Submitted ──approve──▶ Approved
 *     │                  │ └────reject───▶ Rejected
 *     └──cancel──▶ Cancelled ◀──cancel──┘
 */
export const TRANSITIONS: Record<Action, TransitionRule> = {
  submit: { from: ["Draft"], to: "Submitted", role: "Creator", ownerOnly: true },
  approve: { from: ["Submitted"], to: "Approved", role: "Reviewer", ownerOnly: false },
  reject: { from: ["Submitted"], to: "Rejected", role: "Reviewer", ownerOnly: false },
  cancel: { from: ["Draft", "Submitted"], to: "Cancelled", role: "Creator", ownerOnly: true },
};

/**
 * Checks that `actor` may apply `action` to `request` and returns the new
 * status. Throws FORBIDDEN for role or ownership problems and
 * INVALID_TRANSITION when the request is in the wrong status.
 */
export function assertTransition(request: RequestRecord, action: Action, actor: User): Status {
  const rule = TRANSITIONS[action];

  if (actor.role !== rule.role) {
    throw new AppError("FORBIDDEN", `Only a ${rule.role} can ${action} a request.`, {
      action,
      requiredRole: rule.role,
      actorRole: actor.role,
    });
  }

  if (rule.ownerOnly && request.createdBy !== actor.id) {
    throw new AppError("FORBIDDEN", `Only the creator of this request can ${action} it.`, {
      action,
    });
  }

  if (!rule.from.includes(request.status)) {
    throw new AppError(
      "INVALID_TRANSITION",
      `Cannot ${action} a request that is ${request.status}. Allowed from: ${rule.from.join(", ")}.`,
      { action, currentStatus: request.status, allowedFrom: rule.from, to: rule.to },
    );
  }

  return rule.to;
}

/** Actions this user could take on this request right now (used by the UI). */
export function availableActions(request: RequestRecord, actor: User): Action[] {
  return (Object.keys(TRANSITIONS) as Action[]).filter((action) => {
    try {
      assertTransition(request, action, actor);
      return true;
    } catch {
      return false;
    }
  });
}
