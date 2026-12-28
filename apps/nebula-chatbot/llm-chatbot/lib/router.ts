import type { RouteKind, RouteTarget } from "./config";

export interface RouteDecision {
  kind: RouteKind;
  // Which model actually answers. Search results are summarised by the chat model.
  target: RouteTarget;
  reason: string;
}

// Signals that the user wants live / current information -> trigger web search.
// (0.5B models are unreliable at *deciding* to search, so we drive it here.)
const SEARCH_PATTERNS: RegExp[] = [
  /\b(latest|newest|recent|recently|current|currently|today|tonight|yesterday|tomorrow)\b/i,
  /\b(news|headline|weather|forecast|temperature|price|stock|score|standings)\b/i,
  /\b(who\s+won|who\s+is\s+winning|release\s+date|when\s+is|when\s+does|how\s+much\s+is)\b/i,
  /\b(this\s+(week|month|year)|right\s+now|as\s+of\s+now|up\s+to\s+date)\b/i,
  /\b(202[6-9]|203\d)\b/, // explicit recent/future years
  /\b(search|google|look\s+up|find\s+out\s+online)\b/i,
];

// Signals that the request is about programming -> route to the coder model.
const CODE_PATTERNS: RegExp[] = [
  /\b(code|coding|program|programming|function|method|class|api|sdk)\b/i,
  /\b(bug|debug|error|exception|stack\s*trace|traceback|compile|refactor|optimi[sz]e)\b/i,
  /\b(python|javascript|typescript|java|c\+\+|c#|golang|\bgo\b|rust|ruby|php|kotlin|swift|sql|bash|shell|regex)\b/i,
  /\b(algorithm|leetcode|snippet|syntax|npm|pip|git|docker|kubernetes)\b/i,
  /```/, // a fenced code block in the message
];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((re) => re.test(text));
}

export function decideRoute(lastUserMessage: string): RouteDecision {
  const text = lastUserMessage ?? "";

  if (matchesAny(text, SEARCH_PATTERNS)) {
    return {
      kind: "search",
      target: "chat",
      reason: "Detected a request for current/live information.",
    };
  }

  if (matchesAny(text, CODE_PATTERNS)) {
    return {
      kind: "code",
      target: "code",
      reason: "Detected a programming-related request.",
    };
  }

  return { kind: "chat", target: "chat", reason: "General conversation." };
}

// Map an OpenAI-style `model` string to a route. Explicit model names force a
// specific backend; "nebula"/"auto"/empty fall back to smart routing.
export function resolveRoute(model: string, lastUserMessage: string): RouteDecision {
  const m = (model ?? "").trim().toLowerCase();

  if (m === "nebula-search") {
    return { kind: "search", target: "chat", reason: "Forced web search." };
  }
  if (m === "nebula-code" || m.includes("hammer") || m.includes("coder")) {
    return { kind: "code", target: "code", reason: "Forced coder model." };
  }
  if (m === "nebula-chat" || m.includes("qwen")) {
    return { kind: "chat", target: "chat", reason: "Forced chat model." };
  }
  // "nebula", "auto", "nebula-auto", "", or anything unknown -> smart routing.
  return decideRoute(lastUserMessage);
}
