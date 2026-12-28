import { NextRequest } from "next/server";
import { verifyApiKey } from "@/lib/apikey";

export const runtime = "nodejs";

const MODELS = [
  { id: "nebula", description: "Smart auto-routing (chat / code / web search)" },
  { id: "nebula-chat", description: "Force the Qwen2.5-0.5B chat model" },
  { id: "nebula-code", description: "Force the Hammer2.1-0.5B coder model" },
  { id: "nebula-search", description: "Force a web-search-grounded answer" },
];

export async function GET(req: NextRequest) {
  if (!verifyApiKey(req.headers.get("authorization"))) {
    return new Response(
      JSON.stringify({ error: { message: "Invalid API key.", type: "invalid_api_key" } }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  const created = Math.floor(Date.now() / 1000);
  return Response.json({
    object: "list",
    data: MODELS.map((m) => ({
      id: m.id,
      object: "model",
      created,
      owned_by: "nebula",
      description: m.description,
    })),
  });
}
