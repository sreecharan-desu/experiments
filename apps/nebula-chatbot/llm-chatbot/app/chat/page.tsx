"use client";

import { useEffect, useRef, useState } from "react";
import { useChat, type RouteKind, type UIMessage } from "@/lib/useChat";
import { Markdown } from "../components/Markdown";

const ROUTE_LABEL: Record<RouteKind, { text: string; className: string }> = {
  chat: { text: "chat · Qwen2.5", className: "badge-chat" },
  code: { text: "code · Hammer2.1", className: "badge-code" },
  search: { text: "web search", className: "badge-search" },
};

const SUGGESTIONS = [
  "Explain quantum entanglement simply",
  "Write a Python function to check for a palindrome",
  "What's the latest news about AI today?",
  "Give me 3 dinner ideas with chicken",
];

export default function ChatPage() {
  const { messages, isStreaming, send, clear, stop } = useChat();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = () => {
    if (!input.trim() || isStreaming) return;
    send(input);
    setInput("");
    requestAnimationFrame(() => taRef.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <span className="dot" />
          <div>
            <h1>nebula</h1>
            <p>qwen2.5 · hammer2.1 · web search</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button className="ghost-btn" onClick={clear} disabled={isStreaming}>
            New chat
          </button>
        )}
      </header>

      <main className="chat">
        {messages.length === 0 ? (
          <div className="empty">
            <h2>What can I help with?</h2>
            <p>Chat, code, or ask about something current — I&apos;ll route it to the right model.</p>
            <div className="suggestions">
              {SUGGESTIONS.map((s) => (
                <button key={s} onClick={() => send(s)} className="suggestion">
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="messages">
            {messages.map((m, i) => (
              <MessageBubble
                key={m.id}
                message={m}
                streaming={isStreaming}
                isLast={i === messages.length - 1}
              />
            ))}
            <div ref={bottomRef} />
          </div>
        )}
      </main>

      <footer className="composer">
        <div className="composer-inner">
          <textarea
            ref={taRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Message Nebula…"
            rows={1}
            autoFocus
          />
          {isStreaming ? (
            <button className="send-btn stop" onClick={stop} title="Stop">
              ■
            </button>
          ) : (
            <button
              className="send-btn"
              onClick={submit}
              disabled={!input.trim()}
              title="Send"
            >
              ↑
            </button>
          )}
        </div>
        <p className="hint">Small local models on Oracle Cloud — replies may be brief and slow.</p>
      </footer>
    </div>
  );
}

function MessageBubble({
  message,
  streaming,
  isLast,
}: {
  message: UIMessage;
  streaming: boolean;
  isLast: boolean;
}) {
  const isUser = message.role === "user";
  const label = message.route ? ROUTE_LABEL[message.route] : null;
  const isActive = streaming && isLast && !isUser;
  const showCursor = isActive && message.content === "";

  return (
    <div className={`bubble-row ${isUser ? "user" : "assistant"}`}>
      <div className={`bubble ${isUser ? "user" : "assistant"} ${message.error ? "error" : ""}`}>
        {label && (
          <div className="meta-row">
            <span className={`badge ${label.className}`}>{label.text}</span>
          </div>
        )}
        {showCursor ? (
          <span className="typing">
            <span></span>
            <span></span>
            <span></span>
          </span>
        ) : isUser ? (
          <p className="user-text">{message.content}</p>
        ) : (
          <div className={isActive ? "streaming" : undefined}>
            <Markdown>{message.content || "…"}</Markdown>
          </div>
        )}
        {message.sources && message.sources.length > 0 && (
          <div className="sources">
            {message.sources.map((s, i) => (
              <a key={i} href={s.url} target="_blank" rel="noopener noreferrer" className="source">
                <span className="source-num">{i + 1}</span>
                {new URL(s.url).hostname.replace(/^www\./, "")}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
