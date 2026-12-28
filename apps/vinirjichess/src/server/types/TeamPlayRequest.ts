export type TeamPlayRequestKind = "direct" | "open";

export type TeamPlayRequestStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "expired"
  | "cancelled";

export type ColorPreference = "white" | "black" | "random";

export type TeamPlayTimeControl = {
  initialMs: number;
  incrementMs: number;
};

export type TeamPlayRequest = {
  requestId: string;
  teamId: string;
  kind: TeamPlayRequestKind;
  fromUserId: string;
  fromUsername: string;
  toUserId?: string;
  status: TeamPlayRequestStatus;
  acceptedByUserId?: string;
  acceptedByUsername?: string;
  timeControl: TeamPlayTimeControl;
  colorPreference: ColorPreference;
  gameId?: string;
  createdAt: string;
  expiresAt: string;
};

export type TeamFriendlyGame = {
  gameId: string;
  kind: "team_friendly";
  teamId: string;
  playRequestId: string;
  status: "waiting" | "finished";
  whiteUserId: string;
  blackUserId: string;
  whiteUsername: string;
  blackUsername: string;
  timeControl: { initial: number; increment: number };
  userId: string;
  opponentUserId: string;
  createdAt: string;
};

/** WS + tournament layers use `{ initial, increment }`. */
export function toWsTimeControl(tc: TeamPlayTimeControl) {
  return { initial: tc.initialMs, increment: tc.incrementMs };
}

export const TEAM_PLAY_REQUEST_TTL_MS = 15 * 60_000;


export type TeamLiveGame = {
  gameId: string;
  teamId: string;
  status: "waiting" | "active" | "finished";
  whiteUserId: string;
  blackUserId: string;
  whiteUsername: string;
  blackUsername: string;
  timeControl: { initial: number; increment: number };
  fen: string;
  createdAt: string;
  youPlay?: "white" | "black";
};
