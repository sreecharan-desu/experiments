import { randomUUID } from "crypto";
import { DynamoService } from "@/server/aws/dynamoService";
import type { FeedbackKind, FeedbackReport, FeedbackStatus } from "@/server/types/Feedback";

const TABLE = process.env.DDB_FEEDBACK_TABLE || "FeedbackReports";

export type CreateFeedbackInput = {
  kind: FeedbackKind;
  message: string;
  pagePath: string;
  userId: string;
  username: string;
  name: string;
  email?: string;
  userAgent?: string;
};

export const FeedbackRepository = {
  async create(input: CreateFeedbackInput): Promise<FeedbackReport> {
    const now = new Date().toISOString();
    const report: FeedbackReport = {
      reportId: randomUUID(),
      kind: input.kind,
      message: input.message,
      pagePath: input.pagePath,
      status: "open",
      createdAt: now,
      updatedAt: now,
      userId: input.userId,
      username: input.username,
      name: input.name,
      ...(input.email ? { email: input.email } : {}),
      ...(input.userAgent ? { userAgent: input.userAgent } : {}),
    };
    await DynamoService.putItem(TABLE, report);
    return report;
  },

  async list(limit = 100): Promise<FeedbackReport[]> {
    const rows = await DynamoService.scanAll<FeedbackReport>(TABLE);
    return rows
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, Math.max(1, Math.min(limit, 200)));
  },

  async get(reportId: string): Promise<FeedbackReport | null> {
    return DynamoService.getItem<FeedbackReport>(TABLE, { reportId });
  },

  async setStatus(reportId: string, status: FeedbackStatus): Promise<void> {
    await DynamoService.updateItem(
      TABLE,
      { reportId },
      "SET #status = :status, updatedAt = :updatedAt",
      { ":status": status, ":updatedAt": new Date().toISOString() },
      { "#status": "status" },
    );
  },
};
