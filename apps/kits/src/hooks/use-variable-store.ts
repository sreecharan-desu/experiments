"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createEmptyStore,
  normalizeStore,
  setTokenValue,
  type LibraryVariableStore,
} from "@/lib/variable-store";
import { countFilledVariables, type VariableMap } from "@/lib/variables";

export function useVariableStore(paymentId: string) {
  const [store, setStore] = useState<LibraryVariableStore>(createEmptyStore);
  const [syncing, setSyncing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persistRemote = useCallback(
    async (next: LibraryVariableStore) => {
      if (!paymentId) return;
      setSyncing(true);
      try {
        await fetch("/api/library/variables", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ paymentId, store: next }),
        });
      } catch {
        // Will retry on next edit
      } finally {
        setSyncing(false);
      }
    },
    [paymentId]
  );

  useEffect(() => {
    if (!paymentId) {
      setLoaded(true);
      return;
    }

    async function load() {
      try {
        const res = await fetch(
          `/api/library/variables?payment_id=${encodeURIComponent(paymentId)}`
        );
        if (res.ok) {
          const data = await res.json();
          setStore(normalizeStore(data.store ?? data.variables));
        }
      } catch {
        // Empty store until save
      } finally {
        setLoaded(true);
      }
    }

    void load();
  }, [paymentId]);

  const updateToken = useCallback(
    (
      raw: string,
      value: string,
      scope: "profile" | "global" | "template",
      filePath?: string
    ) => {
      setStore((prev) => {
        const next = setTokenValue(prev, raw, value, { scope, filePath });
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          void persistRemote(next);
        }, 800);
        return next;
      });
    },
    [persistRemote]
  );

  const saveProfile = useCallback(
    (profile: VariableMap) => {
      setStore((prev) => {
        const next: LibraryVariableStore = {
          ...prev,
          profile,
          updatedAt: new Date().toISOString(),
        };
        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          void persistRemote(next);
        }, 800);
        return next;
      });
    },
    [persistRemote]
  );

  return {
    store,
    loaded,
    syncing,
    updateToken,
    saveProfile,
    profileFillCount: countFilledVariables(store.profile),
  };
}
