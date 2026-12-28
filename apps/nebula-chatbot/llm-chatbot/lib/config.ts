// Central configuration, read from environment variables.
// All values are server-side only (never exposed to the browser).

const GATEWAY = (process.env.LLM_GATEWAY_URL ?? "").replace(/\/$/, "");

if (!GATEWAY && process.env.NODE_ENV !== "production") {
  // Helpful during local dev; in production Vercel injects the env vars.
  console.warn(
    "[config] LLM_GATEWAY_URL is not set. Set it in .env.local (see .env.local.example)."
  );
}

export const config = {
  gateway: GATEWAY,
  apiKey: process.env.LLM_API_KEY ?? "",
  tavilyApiKey: process.env.TAVILY_API_KEY ?? "",
  braveApiKey: process.env.BRAVE_API_KEY ?? "",

  // The two model back-ends, exposed by the Caddy gateway via path routing.
  endpoints: {
    chat: `${GATEWAY}/chat/v1/chat/completions`,
    code: `${GATEWAY}/code/v1/chat/completions`,
  },

  // Model aliases (set via llama-server `-a`). llama.cpp ignores the exact
  // value but we keep them accurate for logs / OpenAI-compat clients.
  models: {
    chat: "qwen2.5-0.5b-chat",
    code: "hammer2.1-0.5b",
  },

  // The VMs run at -c 2048. Reserve head-room for the response.
  contextTokens: 2048,
  maxResponseTokens: 512,
} as const;

export type RouteTarget = "chat" | "code";
export type RouteKind = "chat" | "code" | "search";
