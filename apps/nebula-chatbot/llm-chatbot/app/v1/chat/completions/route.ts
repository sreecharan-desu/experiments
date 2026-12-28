import { NextRequest } from "next/server";
import { verifyApiKey } from "@/lib/apikey";
import { resolveRoute } from "@/lib/router";
import { webSearch, formatSearchContext, type SearchResult } from "@/lib/search";
import { buildMessages, lastUserText, type ChatMessage } from "@/lib/context";
import { callBackend, backendModelName } from "@/lib/backend";

export const runtime = "nodejs";
export const maxDuration = 60;

interface OpenAIRequest {
  model?: string;
  messages?: ChatMessage[];
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

function errorResponse(message: string, status: number, type = "invalid_request_error") {
  return new Response(JSON.stringify({ error: { message, type } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function genId(): string {
  return "chatcmpl-" + Math.random().toString(36).slice(2, 14);
}

export async function POST(req: NextRequest) {
  // --- API key auth (OpenAI-style Bearer) ---
  if (!verifyApiKey(req.headers.get("authorization"))) {
    return errorResponse(
      "Invalid API key. Generate one at the Nebula dashboard.",
      401,
      "invalid_api_key"
    );
  }

  if (!process.env.LLM_GATEWAY_URL || !process.env.LLM_API_KEY) {
    return errorResponse("Server is not configured.", 500, "server_error");
  }

  let body: OpenAIRequest;
  try {
    body = (await req.json()) as OpenAIRequest;
  } catch {
    return errorResponse("Invalid JSON body.", 400);
  }

  const history = Array.isArray(body.messages) ? body.messages : [];
  if (history.length === 0) {
    return errorResponse("`messages` is required.", 400);
  }

  const requestedModel = body.model ?? "nebula";
  const userText = lastUserText(history);
  const decision = resolveRoute(requestedModel, userText);

  // Web search (server-driven) when routed to search.
  let sources: SearchResult[] = [];
  let searchContext = "";
  if (decision.kind === "search") {
    sources = await webSearch(userText, 4);
    searchContext = formatSearchContext(sources);
  }

  const messages = buildMessages(decision.kind, history, searchContext);
  const backendModel = backendModelName(decision.target);
  const created = Math.floor(Date.now() / 1000);
  const id = genId();
  const wantStream = body.stream === true;

  const upstream = await callBackend({
    kind: decision.kind,
    target: decision.target,
    messages,
    stream: wantStream,
    maxTokens: body.max_tokens,
    temperature: body.temperature,
  });

  if (!upstream || !upstream.ok || !upstream.body) {
    return errorResponse(
      `Upstream model error (${upstream?.status ?? 502}).`,
      502,
      "server_error"
    );
  }

  // Skip the url-less "Quick answer" entry so the list lines up with [n] citations.
  const sourcesMeta = sources
    .filter((s) => s.url)
    .map((s) => ({ title: s.title, url: s.url }));

  // ---------------- Non-streaming ----------------
  if (!wantStream) {
    const data = await upstream.json();
    const content: string = data?.choices?.[0]?.message?.content ?? "";
    return Response.json({
      id,
      object: "chat.completion",
      created,
      model: requestedModel,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content },
          finish_reason: data?.choices?.[0]?.finish_reason ?? "stop",
        },
      ],
      usage: data?.usage ?? undefined,
      route: decision.kind,
      sources: sourcesMeta,
    });
  }

  // ---------------- Streaming (SSE, chat.completion.chunk) ----------------
  const encoder = new TextEncoder();
  const sse = (obj: unknown) => encoder.encode(`data: ${JSON.stringify(obj)}\n\n`);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // Role + routing metadata on the first chunk.
      controller.enqueue(
        sse({
          id,
          object: "chat.completion.chunk",
          created,
          model: requestedModel,
          choices: [{ index: 0, delta: { role: "assistant" }, finish_reason: null }],
          route: decision.kind,
          sources: sourcesMeta,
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
                json.choices?.[0]?.delta?.content ?? json.choices?.[0]?.text;
              if (delta) {
                controller.enqueue(
                  sse({
                    id,
                    object: "chat.completion.chunk",
                    created,
                    model: requestedModel,
                    choices: [{ index: 0, delta: { content: delta }, finish_reason: null }],
                  })
                );
              }
            } catch {
              /* ignore keep-alives / partial fragments */
            }
          }
        }
        controller.enqueue(
          sse({
            id,
            object: "chat.completion.chunk",
            created,
            model: requestedModel,
            choices: [{ index: 0, delta: {}, finish_reason: "stop" }],
          })
        );
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (err) {
        console.error("[v1/chat/completions] stream error:", err);
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
