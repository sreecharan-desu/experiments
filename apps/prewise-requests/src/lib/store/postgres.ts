import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { HistoryEntry, RequestRecord, Status } from "../domain/types";
import type { ListFilter, RequestStore } from "./types";

type Row = {
  id: string;
  title: string;
  description: string;
  status: Status;
  created_by: string;
  created_at: Date;
  updated_at: Date;
};

type HistoryRow = {
  id: string;
  request_id: string;
  from_status: Status | null;
  to_status: Status;
  actor_id: string;
  at: Date;
};

const toRecord = (r: Row): RequestRecord => ({
  id: r.id,
  title: r.title,
  description: r.description,
  status: r.status,
  createdBy: r.created_by,
  createdAt: r.created_at.toISOString(),
  updatedAt: r.updated_at.toISOString(),
});

export class PostgresStore implements RequestStore {
  private sql: postgres.Sql;
  private ready: Promise<void> | null = null;

  constructor(url: string) {
    this.sql = postgres(url, { max: 1, prepare: false, idle_timeout: 20 });
  }

  private init(): Promise<void> {
    this.ready ??= (async () => {
      await this.sql.unsafe(`
        CREATE TABLE IF NOT EXISTS requests (
          id uuid PRIMARY KEY,
          title text NOT NULL,
          description text NOT NULL,
          status text NOT NULL CHECK (status IN ('Draft','Submitted','Approved','Rejected','Cancelled')),
          created_by text NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now(),
          updated_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS requests_created_by_idx ON requests (created_by);
        CREATE INDEX IF NOT EXISTS requests_status_idx ON requests (status);
        CREATE TABLE IF NOT EXISTS request_history (
          id uuid PRIMARY KEY,
          request_id uuid NOT NULL REFERENCES requests (id) ON DELETE CASCADE,
          from_status text,
          to_status text NOT NULL,
          actor_id text NOT NULL,
          at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX IF NOT EXISTS request_history_request_idx ON request_history (request_id, at);
      `);
    })().catch((err) => {
      this.ready = null;
      throw err;
    });
    return this.ready;
  }

  async list(filter: ListFilter): Promise<RequestRecord[]> {
    await this.init();
    const sql = this.sql;
    const byCreator = filter.createdBy ? sql`AND created_by = ${filter.createdBy}` : sql``;
    const byStatus = filter.statuses
      ? sql`AND status = ANY(${sql.array([...filter.statuses])}::text[])`
      : sql``;
    const rows = await sql<Row[]>`
      SELECT * FROM requests
      WHERE true ${byCreator} ${byStatus}
      ORDER BY created_at DESC
    `;
    return rows.map(toRecord);
  }

  async get(id: string): Promise<RequestRecord | null> {
    await this.init();
    const [row] = await this.sql<Row[]>`SELECT * FROM requests WHERE id = ${id}`;
    return row ? toRecord(row) : null;
  }

  async create(record: RequestRecord): Promise<RequestRecord> {
    await this.init();
    return this.sql.begin(async (tx) => {
      const [row] = await tx<Row[]>`
        INSERT INTO requests (id, title, description, status, created_by, created_at, updated_at)
        VALUES (${record.id}, ${record.title}, ${record.description}, ${record.status},
                ${record.createdBy}, ${record.createdAt}::timestamptz, ${record.updatedAt}::timestamptz)
        RETURNING *
      `;
      await tx`
        INSERT INTO request_history (id, request_id, from_status, to_status, actor_id, at)
        VALUES (${randomUUID()}, ${record.id}, NULL, ${record.status}, ${record.createdBy}, ${record.createdAt}::timestamptz)
      `;
      return toRecord(row);
    });
  }

  async updateFields(
    id: string,
    fields: { title?: string; description?: string },
    expected: Status,
  ): Promise<RequestRecord | null> {
    await this.init();
    const [row] = await this.sql<Row[]>`
      UPDATE requests
      SET title = COALESCE(${fields.title ?? null}::text, title),
          description = COALESCE(${fields.description ?? null}::text, description),
          updated_at = now()
      WHERE id = ${id} AND status = ${expected}
      RETURNING *
    `;
    return row ? toRecord(row) : null;
  }

  async changeStatus(id: string, from: Status, to: Status, actorId: string): Promise<RequestRecord | null> {
    await this.init();
    return this.sql.begin(async (tx) => {
      const [row] = await tx<Row[]>`
        UPDATE requests SET status = ${to}, updated_at = now()
        WHERE id = ${id} AND status = ${from}
        RETURNING *
      `;
      if (!row) return null;
      await tx`
        INSERT INTO request_history (id, request_id, from_status, to_status, actor_id)
        VALUES (${randomUUID()}, ${id}, ${from}, ${to}, ${actorId})
      `;
      return toRecord(row);
    });
  }

  async history(id: string): Promise<HistoryEntry[]> {
    await this.init();
    const rows = await this.sql<HistoryRow[]>`
      SELECT * FROM request_history WHERE request_id = ${id} ORDER BY at ASC
    `;
    return rows.map((r) => ({
      id: r.id,
      requestId: r.request_id,
      from: r.from_status,
      to: r.to_status,
      actorId: r.actor_id,
      at: r.at.toISOString(),
    }));
  }
}
