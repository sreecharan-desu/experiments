import { config, type RouteKind } from "./config";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

const SYSTEM_PROMPTS: Record<RouteKind, string> = {
  chat:
    "You are a friendly, concise assistant. Answer clearly and directly. " +
    "If you are unsure, say so briefly instead of inventing facts.",
  code:
    "You are an expert programming assistant. Prefer correct, minimal code. " +
    "Wrap code in fenced blocks with the language tag. Keep explanations short.",
  search:
    "Answer the question using the info below. Be concise (2-4 sentences) and " +
    "cite sources inline like [1]. If the info doesn't cover it, say so briefly.",
};

// Rough token estimate: ~4 characters per token for English text.
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

// Keep the system message + the most recent turns that fit the input budget.
// (The VMs run at -c 2048; leave room for the response.)
function trimHistory(history: ChatMessage[], budgetTokens: number): ChatMessage[] {
  const kept: ChatMessage[] = [];
  let used = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const msg = history[i];
    const cost = estimateTokens(msg.content) + 4;
    if (used + cost > budgetTokens && kept.length > 0) break;
    kept.unshift(msg);
    used += cost;
  }
  return kept;
}

export function buildMessages(
  kind: RouteKind,
  history: ChatMessage[],
  searchContext?: string
): ChatMessage[] {
  const conversation = history.filter((m) => m.role !== "system");

  let system = SYSTEM_PROMPTS[kind];
  if (kind === "search") {
    if (searchContext) {
      system += `\n\nSEARCH RESULTS:\n${searchContext}`;
    } else {
      // Search ran but returned nothing — be honest instead of guessing.
      system =
        "You are a helpful assistant. A web search was attempted for the user's " +
        "question but returned no results. Clearly tell the user you couldn't fetch " +
        "live information right now. You may add general background from your own " +
        "knowledge, but explicitly warn that it may be outdated. Do not invent facts, " +
        "prices, dates, or events.";
    }
  }

  const inputBudget =
    config.contextTokens - config.maxResponseTokens - estimateTokens(system) - 32;

  const trimmed = trimHistory(conversation, Math.max(256, inputBudget));

  return [{ role: "system", content: system }, ...trimmed];
}

export function lastUserText(history: ChatMessage[]): string {
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === "user") return history[i].content;
  }
  return "";
}
