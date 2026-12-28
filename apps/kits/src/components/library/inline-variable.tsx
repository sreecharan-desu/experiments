"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getTokenValue } from "@/lib/variable-store";
import { resolveVariableKey } from "@/lib/variables";
import { cn } from "@/lib/utils";
import type { useVariableStore } from "@/hooks/use-variable-store";

type VariableContextValue = {
  filePath: string;
  store: ReturnType<typeof useVariableStore>["store"];
  updateToken: ReturnType<typeof useVariableStore>["updateToken"];
};

const VariableContext = createContext<VariableContextValue | null>(null);

export function VariableProvider({
  filePath,
  store,
  updateToken,
  children,
}: VariableContextValue & { children: ReactNode }) {
  return (
    <VariableContext.Provider value={{ filePath, store, updateToken }}>
      {children}
    </VariableContext.Provider>
  );
}

function parseToken(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed.startsWith("{{") && trimmed.endsWith("}}")) {
    return trimmed.slice(2, -2).trim();
  }
  return null;
}

export function InlineVariable({ rawToken }: { rawToken: string }) {
  const ctx = useContext(VariableContext);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (!ctx) return <span>{rawToken}</span>;

  const { filePath, store, updateToken } = ctx;
  const value = getTokenValue(rawToken, store, filePath);
  const isProfile = Boolean(resolveVariableKey(rawToken));
  const filled = Boolean(value);

  const save = (scope: "profile" | "global" | "template") => {
    updateToken(rawToken, draft, scope, filePath);
    setEditing(false);
  };

  const startEdit = () => {
    setDraft(value ?? "");
    setEditing(true);
  };

  if (editing) {
    return (
      <span className="var-inline-editor">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (e.metaKey || e.ctrlKey) save("global");
              else if (isProfile) save("profile");
              else save("template");
            }
            if (e.key === "Escape") setEditing(false);
          }}
          onBlur={() => {
            if (!draft.trim()) {
              setEditing(false);
              return;
            }
            if (isProfile) save("profile");
            else save("template");
          }}
          className="var-inline-input"
          placeholder={rawToken}
        />
        {!isProfile && (
          <span className="var-inline-hint">⌘↵ everywhere</span>
        )}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={startEdit}
      className={cn(
        "var-inline",
        filled ? "var-inline--filled" : "var-inline--empty"
      )}
      title={
        filled
          ? `Edit ${rawToken} (click)`
          : `Fill ${rawToken} — saved to your library`
      }
    >
      {filled ? value : `{{${rawToken}}}`}
    </button>
  );
}

export function MarkdownVariableCode({
  className,
  children,
}: {
  className?: string;
  children?: ReactNode;
}) {
  const text = String(children).replace(/\n$/, "");
  const token = parseToken(text);

  if (token) {
    return <InlineVariable rawToken={token} />;
  }

  return <code className={className}>{children}</code>;
}
