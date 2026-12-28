"use client";

import { useEffect, useState } from "react";

export default function KeysPage() {
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);

  const base = origin ? `${origin}/v1` : "/v1";

  const generate = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/keys/generate", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not generate a key.");
      } else {
        setKey(data.key);
      }
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const curlExample = `curl ${base}/chat/completions \\
  -H "Authorization: Bearer ${key ?? "$NEBULA_API_KEY"}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "nebula",
    "messages": [{"role": "user", "content": "hello"}]
  }'`;

  const pyExample = `from openai import OpenAI

client = OpenAI(
    base_url="${base}",
    api_key="${key ?? "NEBULA_API_KEY"}",
)

resp = client.chat.completions.create(
    model="nebula",              # or nebula-chat / nebula-code / nebula-search
    messages=[{"role": "user", "content": "hello"}],
)
print(resp.choices[0].message.content)`;

  return (
    <div className="keys-page">
      <h1 className="keys-title">api keys</h1>
      <p className="keys-sub">
        one key, any openai-compatible client. smart routing across chat, code,
        and web search is built in.
      </p>

      <div className="card">
        <h3>generate a key</h3>
        <p className="muted">
          keys are shown once — copy it now. they stay valid until the signing
          secret is rotated.
        </p>
        <button className="primary-btn" style={{ width: "auto", padding: "10px 18px" }} onClick={generate} disabled={busy}>
          {busy ? "generating…" : key ? "generate another" : "generate new key"}
        </button>

        {error && (
          <p className="text-[12.5px] mt-4" style={{ color: "var(--danger)" }}>
            {error}
          </p>
        )}

        {key && (
          <div className="key-reveal">
            <code>{key}</code>
            <button className="copy-btn" onClick={() => copy(key)}>
              {copied ? "copied" : "copy"}
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <h3>base url</h3>
        <p className="muted">point any openai sdk at this url.</p>
        <div className="key-reveal">
          <code>{base}</code>
          <button className="copy-btn" onClick={() => copy(base)}>
            copy
          </button>
        </div>
      </div>

      <div className="card">
        <h3>curl</h3>
        <pre className="code-block">{curlExample}</pre>
      </div>

      <div className="card">
        <h3>python (openai sdk)</h3>
        <pre className="code-block">{pyExample}</pre>
        <p className="note">
          models: nebula (auto) · nebula-chat · nebula-code · nebula-search
        </p>
      </div>
    </div>
  );
}
