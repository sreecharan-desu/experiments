export type StoredPushSubscription = {
  userId: string;
  /** SHA-256 prefix of the endpoint — Dynamo sort keys cannot hold a full push URL. */
  endpointId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
  createdAt: string;
  lastSeenAt: string;
};

export type PushDispatch = {
  dispatchId: string;
  kind: string;
  createdAt: string;
};

export type PushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
  icon?: string;
  badge?: string;
  renotify?: boolean;
};
