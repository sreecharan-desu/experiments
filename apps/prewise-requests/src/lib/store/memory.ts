import { randomUUID } from "node:crypto";
import type { HistoryEntry, RequestRecord, Status } from "../domain/types";
import type { ListFilter, RequestStore } from "./types";

export class MemoryStore implements RequestStore {
  private requests = new Map<string, RequestRecord>();
  private events: HistoryEntry[] = [];

  async list(filter: ListFilter): Promise<RequestRecord[]> {
    return [...this.requests.values()]
      .filter((r) => !filter.createdBy || r.createdBy === filter.createdBy)
      .filter((r) => !filter.statuses || filter.statuses.includes(r.status))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((r) => ({ ...r }));
  }

  async get(id: string): Promise<RequestRecord | null> {
    const r = this.requests.get(id);
    return r ? { ...r } : null;
  }

  async create(record: RequestRecord): Promise<RequestRecord> {
    this.requests.set(record.id, { ...record });
    this.events.push({
      id: randomUUID(),
      requestId: record.id,
      from: null,
      to: record.status,
      actorId: record.createdBy,
      at: record.createdAt,
    });
    return { ...record };
  }

  async updateFields(
    id: string,
    fields: { title?: string; description?: string },
    expected: Status,
  ): Promise<RequestRecord | null> {
    const r = this.requests.get(id);
    if (!r || r.status !== expected) return null;
    const next = { ...r, ...fields, updatedAt: new Date().toISOString() };
    this.requests.set(id, next);
    return { ...next };
  }

  async changeStatus(id: string, from: Status, to: Status, actorId: string): Promise<RequestRecord | null> {
    const r = this.requests.get(id);
    if (!r || r.status !== from) return null;
    const at = new Date().toISOString();
    const next = { ...r, status: to, updatedAt: at };
    this.requests.set(id, next);
    this.events.push({ id: randomUUID(), requestId: id, from, to, actorId, at });
    return { ...next };
  }

  async history(id: string): Promise<HistoryEntry[]> {
    return this.events.filter((e) => e.requestId === id).map((e) => ({ ...e }));
  }
}
