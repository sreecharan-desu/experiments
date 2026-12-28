export type FeedbackKind = "bug" | "feedback";

export type FeedbackStatus = "open" | "done";

export type FeedbackReport = {
  reportId: string;
  kind: FeedbackKind;
  message: string;
  pagePath: string;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
  userId: string;
  username: string;
  name: string;
  email?: string;
  userAgent?: string;
};
