# nebula-chatbot

chatbot on self-hosted small llms with request routing and web search.

## features

- routes each message to a chat model (qwen2.5 0.5b) or a code model (hammer2.1 0.5b), or to web search
- web search through tavily or brave
- openai-compatible endpoints: `/v1/chat/completions`, `/v1/models`
- api key generation for the compatible endpoints
- password login with a session cookie

## stack

next.js 16 · react 19 · typescript · tailwind css · llama.cpp `llama-server` behind a caddy gateway (oracle cloud)

## run locally

```bash
cd llm-chatbot
npm install
cp .env.example .env.local
npm run dev
```

## env

copy `llm-chatbot/.env.example` to `.env.local`: `LLM_GATEWAY_URL`, `LLM_API_KEY`, `AUTH_EMAIL`, `AUTH_PASSWORD`, `SESSION_SECRET`, `API_KEY_SECRET`, and `TAVILY_API_KEY` or `BRAVE_API_KEY` for search.
