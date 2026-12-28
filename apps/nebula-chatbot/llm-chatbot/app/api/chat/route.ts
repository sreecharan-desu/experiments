import { NextRequest } from "next/server";
import { config } from "@/lib/config";
import { decideRoute } from "@/lib/router";
import { webSearch, formatSearchContext, type SearchResult } from "@/lib/search";
import { buildMessages, lastUserText, type ChatMessage } from "@/lib/context";

export const runtime = "nodejs";
export const maxDuration = 60; // seconds; tiny CPU models are slow, so stream.

interface ChatRequestBody {
  messages: ChatMessage[];
}

// NDJSON event helpers: each line is one JSON object.
function ndjson(obj: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(obj) + "\n");
}

export async function POST(req: NextRequest) {
  if (!config.gateway || !config.apiKey) {
    return new Response(
      JSON.stringify({ error: "Server is not configured (LLM_GATEWAY_URL / LLM_API_KEY)." }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }

  let body: ChatRequestBody;
  try {
    body = (await req.json()) as ChatRequestBody;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const history = Array.isArray(body.messages) ? body.messages : [];
  const userText = lastUserText(history);
  const decision = decideRoute(userText);

  // Run web search up-front if needed.
  let sources: SearchResult[] = [];
  let searchContext = "";
  if (decision.kind === "search") {
    sources = await webSearch(userText, 4);
    searchContext = formatSearchContext(sources);
  }

  const messages = buildMessages(decision.kind, history, searchContext);
  const endpoint =
    decision.target === "code" ? config.endpoints.code : config.endpoints.chat;
  const model =
    decision.target === "code" ? config.models.code : config.models.chat;

  const upstream = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      stream: true,
      temperature:
        decision.kind === "code" ? 0.2 : decision.kind === "search" ? 0.3 : 0.6,
      // Bound search replies so a slow CPU can finish inside the time budget.
      max_tokens: decision.kind === "search" ? 256 : config.maxResponseTokens,
    }),
    signal: AbortSignal.timeout(55000),
  }).catch((err) => {
    console.error("[api/chat] upstream fetch failed:", err);
    return null;
  });

  if (!upstream || !upstream.ok || !upstream.body) {
    const status = upstream?.status ?? 502;
    return new Response(
      JSON.stringify({ error: `Model backend error (${status}).` }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // First event: metadata about routing + sources.
      controller.enqueue(
        ndjson({
          type: "meta",
          route: decision.kind,
          target: decision.target,
          model,
          reason: decision.reason,
          // Skip the url-less "Quick answer" entry so the numbered list
          // matches the [n] citations built in formatSearchContext.
          sources: sources
            .filter((s) => s.url)
            .map((s) => ({ title: s.title, url: s.url })),
        })
      );

      const reader = upstream.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          // Parse OpenAI-style SSE: lines beginning with "data: ".
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (payload === "[DONE]") continue;
            try {
              const json = JSON.parse(payload);
              const delta: string | undefined =
                json.choices?.[0]?.delta?.content ??
                json.choices?.[0]?.text;
              if (delta) {
                controller.enqueue(ndjson({ type: "delta", text: delta }));
              }
            } catch {
              // Ignore keep-alives / partial fragments.
            }
          }
        }
        controller.enqueue(ndjson({ type: "done" }));
      } catch (err) {
        console.error("[api/chat] stream error:", err);
        controller.enqueue(ndjson({ type: "error", message: "Stream interrupted." }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      // Disable proxy buffering so tokens flush as they arrive (steadier stream).
      "X-Accel-Buffering": "no",
    },
  });
}
