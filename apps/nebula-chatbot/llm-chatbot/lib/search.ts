import { config } from "./config";

export interface SearchResult {
  title: string;
  url: string;
  description: string;
}

const UA =
  "Mozilla/5.0 (compatible; llm-chatbot/1.0; +https://vercel.com)";

// Primary provider: Tavily (free tier, no card). Requires TAVILY_API_KEY.
async function tavilySearch(query: string, count = 5): Promise<SearchResult[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.tavilyApiKey}`,
    },
    body: JSON.stringify({
      query,
      max_results: count,
      search_depth: "basic",
      include_answer: true,
    }),
    signal: AbortSignal.timeout(9000),
  });

  if (!res.ok) throw new Error(`Tavily search failed: ${res.status}`);

  const data = (await res.json()) as {
    answer?: string;
    results?: Array<{ title: string; url: string; content: string }>;
  };

  const results: SearchResult[] = (data.results ?? [])
    .slice(0, count)
    .map((r) => ({
      title: r.title,
      url: r.url,
      description: stripTags(r.content ?? ""),
    }));

  // Tavily's synthesized answer is gold for a 0.5B model — surface it first.
  if (data.answer) {
    results.unshift({ title: "Quick answer", url: "", description: data.answer });
  }

  return results;
}

// Provider: Brave Search API (free tier). Requires BRAVE_API_KEY.
async function braveSearch(query: string, count = 5): Promise<SearchResult[]> {
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(count));

  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "Accept-Encoding": "gzip",
      "X-Subscription-Token": config.braveApiKey,
    },
    // Brave free tier is 1 req/s; keep it snappy.
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Brave search failed: ${res.status}`);
  }

  const data = (await res.json()) as {
    web?: { results?: Array<{ title: string; url: string; description: string }> };
  };

  return (data.web?.results ?? []).slice(0, count).map((r) => ({
    title: r.title,
    url: r.url,
    description: stripTags(r.description ?? ""),
  }));
}

// Fallback provider: DuckDuckGo lite HTML (no key). Best-effort scrape.
async function duckDuckGoSearch(query: string, count = 5): Promise<SearchResult[]> {
  const res = await fetch("https://lite.duckduckgo.com/lite/", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": UA,
    },
    body: new URLSearchParams({ q: query }),
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) throw new Error(`DuckDuckGo search failed: ${res.status}`);

  const html = await res.text();
  const results: SearchResult[] = [];

  // Lite layout: result links look like <a rel="nofollow" href="URL" class='result-link'>TITLE</a>
  // Match any anchor, then check its attributes, so the order of class and
  // href inside the tag does not matter.
  const linkRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) && results.length < count) {
    const attrs = m[1];
    if (!/class=['"]result-link['"]/i.test(attrs)) continue;
    const href = /href=['"]([^'"]+)['"]/i.exec(attrs);
    if (!href) continue;
    const url = decodeDdgUrl(href[1]);
    const title = stripTags(m[2]).trim();
    if (url && title) results.push({ title, url, description: "" });
  }

  return results;
}

export async function webSearch(query: string, count = 5): Promise<SearchResult[]> {
  // Preferred: Tavily (free, works from serverless).
  try {
    if (config.tavilyApiKey) return await tavilySearch(query, count);
  } catch (err) {
    console.warn("[search] Tavily failed, trying next provider:", err);
  }
  // Optional: Brave, if a key is present.
  try {
    if (config.braveApiKey) return await braveSearch(query, count);
  } catch (err) {
    console.warn("[search] Brave failed, falling back to DuckDuckGo:", err);
  }
  // Last resort: keyless DuckDuckGo scrape (often blocked on datacenter IPs).
  try {
    return await duckDuckGoSearch(query, count);
  } catch (err) {
    console.warn("[search] DuckDuckGo fallback failed:", err);
    return [];
  }
}

// Build a VERY compact context block. These VMs are ~1/8-OCPU, so every token
// of prompt costs ~150ms of eval. Lead with Tavily's synthesized answer and
// keep sources to bare title+url so the model can start generating quickly.
export function formatSearchContext(results: SearchResult[]): string {
  if (results.length === 0) return "";
  const answer = results.find((r) => !r.url);
  const web = results.filter((r) => r.url).slice(0, 3);

  const parts: string[] = [];
  if (answer?.description) {
    parts.push(`Summary: ${truncate(answer.description, 400)}`);
  }
  web.forEach((r, i) => {
    // Only include snippets when there is no synthesized answer to lean on.
    const desc = !answer && r.description ? ` — ${truncate(r.description, 110)}` : "";
    parts.push(`[${i + 1}] ${r.title}${desc}\n${r.url}`);
  });
  return parts.join("\n");
}

function stripTags(s: string): string {
  return s.replace(/<[^>]*>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
}

function truncate(s: string, n: number): string {
  return s.length > n ? s.slice(0, n - 1) + "…" : s;
}

function decodeDdgUrl(href: string): string {
  // DDG lite sometimes wraps links as /l/?uddg=<encoded>
  try {
    if (href.startsWith("//duckduckgo.com/l/") || href.includes("uddg=")) {
      const u = new URL(href.startsWith("//") ? `https:${href}` : href);
      const target = u.searchParams.get("uddg");
      if (target) return decodeURIComponent(target);
    }
  } catch {
    /* ignore */
  }
  return href;
}
