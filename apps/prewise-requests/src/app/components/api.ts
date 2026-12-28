import type { Action, HistoryEntry, RequestRecord, Status, User } from "@/lib/domain/types";

export type RequestView = RequestRecord & { availableActions: Action[] };
export type RequestDetail = RequestView & { history: HistoryEntry[] };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
    readonly details?: unknown,
  ) {
    super(message);
  }

  fieldErrors(): Record<string, string> {
    if (!Array.isArray(this.details)) return {};
    return Object.fromEntries(
      (this.details as { path: string; message: string }[]).map((d) => [d.path, d.message]),
    );
  }
}

async function call<T>(userId: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { "content-type": "application/json", "x-user-id": userId, ...init?.headers },
    cache: "no-store",
  });
  const body = await res.json();
  if (!res.ok) throw new ApiError(body.error.message, body.error.code, res.status, body.error.details);
  return body.data as T;
}

export const api = {
  users: () => fetch("/api/users").then((r) => r.json()).then((b) => b.data as User[]),
  list: (userId: string, status?: Status) =>
    call<RequestView[]>(userId, `/api/requests${status ? `?status=${status}` : ""}`),
  get: (userId: string, id: string) => call<RequestDetail>(userId, `/api/requests/${id}`),
  create: (userId: string, input: { title: string; description: string }) =>
    call<RequestView>(userId, "/api/requests", { method: "POST", body: JSON.stringify(input) }),
  transition: (userId: string, id: string, action: Action) =>
    call<RequestView>(userId, `/api/requests/${id}/transitions`, {
      method: "POST",
      body: JSON.stringify({ action }),
    }),
};
