"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RouteKind = "chat" | "code" | "search";

export interface Source {
  title: string;
  url: string;
}

export interface UIMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  route?: RouteKind;
  sources?: Source[];
  error?: boolean;
}

const STORAGE_KEY = "llm-chatbot:messages";

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function useChat() {
  const [messages, setMessages] = useState<UIMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Load persisted history once on mount.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved));
    } catch {
      /* ignore */
    }
  }, []);

  // Persist on change.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-100)));
    } catch {
      /* ignore */
    }
  }, [messages]);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
    setIsStreaming(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || isStreaming) return;

      const userMsg: UIMessage = { id: newId(), role: "user", content: trimmed };
      const assistantId = newId();
      const assistantMsg: UIMessage = { id: assistantId, role: "assistant", content: "" };

      const history = [...messages, userMsg];
      setMessages([...history, assistantMsg]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const patch = (fn: (m: UIMessage) => UIMessage) =>
        setMessages((prev) => prev.map((m) => (m.id === assistantId ? fn(m) : m)));

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history.map((m) => ({ role: m.role, content: m.content })),
          }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          const err = await res.json().catch(() => ({ error: "Request failed." }));
          patch((m) => ({ ...m, content: err.error ?? "Request failed.", error: true }));
          setIsStreaming(false);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.trim()) continue;
            let evt: {
              type: string;
              text?: string;
              route?: RouteKind;
              sources?: Source[];
              message?: string;
            };
            try {
              evt = JSON.parse(line);
            } catch {
              continue;
            }
            if (evt.type === "meta") {
              patch((m) => ({ ...m, route: evt.route, sources: evt.sources }));
            } else if (evt.type === "delta" && evt.text) {
              patch((m) => ({ ...m, content: m.content + evt.text }));
            } else if (evt.type === "error") {
              patch((m) => ({
                ...m,
                content: m.content || evt.message || "Error.",
                error: true,
              }));
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          patch((m) => ({
            ...m,
            content: m.content || "Network error. Is the model backend reachable?",
            error: true,
          }));
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [messages, isStreaming]
  );

  return { messages, isStreaming, send, clear, stop };
}
