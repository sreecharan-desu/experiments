import { config, type RouteKind, type RouteTarget } from "./config";
import type { ChatMessage } from "./context";

export interface BackendParams {
  kind: RouteKind;
  target: RouteTarget;
  messages: ChatMessage[];
  stream: boolean;
  maxTokens?: number;
  temperature?: number;
}

function tempFor(kind: RouteKind): number {
  return kind === "code" ? 0.2 : kind === "search" ? 0.3 : 0.6;
}

// Fire a request at the correct model backend (via the Caddy gateway).
export function callBackend(p: BackendParams): Promise<Response | null> {
  const endpoint =
    p.target === "code" ? config.endpoints.code : config.endpoints.chat;
  const model = p.target === "code" ? config.models.code : config.models.chat;
  const maxTokens =
    p.maxTokens ?? (p.kind === "search" ? 256 : config.maxResponseTokens);

  return fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: p.messages,
      stream: p.stream,
      temperature: p.temperature ?? tempFor(p.kind),
      max_tokens: maxTokens,
    }),
    signal: AbortSignal.timeout(55000),
  }).catch((err) => {
    console.error("[backend] fetch failed:", err);
    return null;
  });
}

export function backendModelName(target: RouteTarget): string {
  return target === "code" ? config.models.code : config.models.chat;
}
