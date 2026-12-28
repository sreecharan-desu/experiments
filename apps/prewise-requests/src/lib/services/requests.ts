import { randomUUID } from "node:crypto";
import { AppError } from "../domain/errors";
import type { Action, HistoryEntry, RequestRecord, Status, User } from "../domain/types";
import { STATUSES } from "../domain/types";
import { assertTransition, availableActions } from "../domain/workflow";
import type { RequestStore } from "../store/types";
import type { CreateRequestInput, UpdateDraftInput } from "../validation";

export interface RequestView extends RequestRecord {
  availableActions: Action[];
}

/** Reviewers never see drafts; creators only see their own requests. */
function canView(request: RequestRecord, actor: User): boolean {
  if (actor.role === "Reviewer") return request.status !== "Draft";
  return request.createdBy === actor.id;
}

const view = (request: RequestRecord, actor: User): RequestView => ({
  ...request,
  availableActions: availableActions(request, actor),
});

/**
 * Business logic for requests. Knows nothing about HTTP: it takes a store
 * and an acting user and throws AppError on any rule violation.
 */
export class RequestService {
  constructor(private readonly store: RequestStore) {}

  async list(actor: User, status?: Status): Promise<RequestView[]> {
    const visible: readonly Status[] | undefined =
      actor.role === "Reviewer" ? STATUSES.filter((s) => s !== "Draft") : undefined;
    const statuses = status ? (visible && !visible.includes(status) ? [] : [status]) : visible;
    if (statuses && statuses.length === 0) return [];
    const rows = await this.store.list({
      createdBy: actor.role === "Creator" ? actor.id : undefined,
      statuses,
    });
    return rows.map((r) => view(r, actor));
  }

  async get(id: string, actor: User): Promise<RequestView & { history: HistoryEntry[] }> {
    const request = await this.findVisible(id, actor);
    return { ...view(request, actor), history: await this.store.history(id) };
  }

  async create(input: CreateRequestInput, actor: User): Promise<RequestView> {
    if (actor.role !== "Creator") {
      throw new AppError("FORBIDDEN", "Only a Creator can create requests.", { actorRole: actor.role });
    }
    const now = new Date().toISOString();
    const created = await this.store.create({
      id: randomUUID(),
      title: input.title,
      description: input.description,
      status: "Draft",
      createdBy: actor.id,
      createdAt: now,
      updatedAt: now,
    });
    return view(created, actor);
  }

  async updateDraft(id: string, input: UpdateDraftInput, actor: User): Promise<RequestView> {
    const request = await this.findVisible(id, actor);
    if (actor.role !== "Creator" || request.createdBy !== actor.id) {
      throw new AppError("FORBIDDEN", "Only the creator of this request can edit it.");
    }
    if (request.status !== "Draft") {
      throw new AppError("INVALID_TRANSITION", `Only Draft requests can be edited; this one is ${request.status}.`, {
        currentStatus: request.status,
      });
    }
    const updated = await this.store.updateFields(id, input, "Draft");
    if (!updated) throw new AppError("CONFLICT", "The request changed while you were editing it. Reload and try again.");
    return view(updated, actor);
  }

  async transition(id: string, action: Action, actor: User): Promise<RequestView> {
    const request = await this.findVisible(id, actor);
    const to = assertTransition(request, action, actor);
    const updated = await this.store.changeStatus(id, request.status, to, actor.id);
    if (!updated) {
      throw new AppError("CONFLICT", "The request changed status in the meantime. Reload and try again.", {
        action,
      });
    }
    return view(updated, actor);
  }

  private async findVisible(id: string, actor: User): Promise<RequestRecord> {
    const request = await this.store.get(id);
    if (!request || !canView(request, actor)) {
      throw new AppError("NOT_FOUND", `Request ${id} was not found.`);
    }
    return request;
  }
}
