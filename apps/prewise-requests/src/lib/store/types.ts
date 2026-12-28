import type { HistoryEntry, RequestRecord, Status } from "../domain/types";

export interface ListFilter {
  createdBy?: string;
  statuses?: readonly Status[];
}

/**
 * Storage port. The service layer depends only on this interface, so the
 * in-memory and Postgres stores are interchangeable.
 */
export interface RequestStore {
  list(filter: ListFilter): Promise<RequestRecord[]>;
  get(id: string): Promise<RequestRecord | null>;
  create(record: RequestRecord): Promise<RequestRecord>;
  /** Updates title/description only while the request is still in `expected` status. */
  updateFields(
    id: string,
    fields: { title?: string; description?: string },
    expected: Status,
  ): Promise<RequestRecord | null>;
  /**
   * Compare-and-set status change. Returns null if the request is no longer
   * in `from`, so two concurrent transitions can never both win.
   */
  changeStatus(id: string, from: Status, to: Status, actorId: string): Promise<RequestRecord | null>;
  history(id: string): Promise<HistoryEntry[]>;
}
