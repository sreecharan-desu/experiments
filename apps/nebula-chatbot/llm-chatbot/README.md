# Nebula — local LLM chatbot

A Next.js chat app that talks to two tiny models running on Oracle Cloud VMs, with automatic routing and web search.

- **Chat** → `Qwen2.5-0.5B-Instruct`
- **Code** → `Hammer2.1-0.5b`
- **Web search** → Brave Search API (DuckDuckGo fallback), results summarised by the chat model

The server decides per-message which path to use (see `lib/router.ts`), then streams tokens back to the browser.

## Architecture

```
Browser ──► Next.js /api/chat (router + search) ──► Caddy gateway (HTTPS)
                                                     ├─ /chat ─► Qwen  VM
                                                     └─ /code ─► Hammer VM (private)
```

The backend models are OpenAI-compatible (`llama.cpp` server). The route proxies their SSE
stream and re-emits it as NDJSON, which the client renders incrementally.

## Local development

1. Copy env and fill in values:

   ```bash
   cp .env.local.example .env.local
   ```

   | Variable | Required | Notes |
   |---|---|---|
   | `LLM_GATEWAY_URL` | yes | Base URL of the Caddy gateway |
   | `LLM_API_KEY` | yes | Secret bearer token enforced by llama-server |
   | `BRAVE_API_KEY` | no | Enables high-quality web search |

2. Install and run:

   ```bash
   npm install
   npm run dev
   ```

   Open http://localhost:3000

## Deploy to Vercel

1. Push this folder to a Git repo.
2. Import into Vercel; set **Root Directory** to `llm-chatbot` (if the repo root differs).
3. Add the env vars above in **Project → Settings → Environment Variables**.
4. Deploy.

> Note: replies stream but are slow (~4 tok/s) because the models run on 1 GB CPU VMs.
> The `/api/chat` route sets `maxDuration = 60`.

## Notes / roadmap

- Memory is currently client-side history + server-side trimming to fit the 2048-token window.
- Next steps: rolling-summary + vector RAG for long-term, cross-chat memory.
- Image understanding is not supported (no vision model fits in 1 GB).
