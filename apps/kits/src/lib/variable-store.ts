import {
  applyVariables,
  extractVariableTokens,
  normalizeVarToken,
  resolveVariableKey,
  type VariableKey,
  type VariableMap,
} from "./variables";

export type LibraryVariableStore = {
  profile: VariableMap;
  /** Global fills for any {{token}} — applies across all templates */
  fills: Record<string, string>;
  /** Per-template fills — overrides global for that file */
  templates: Record<string, Record<string, string>>;
  updatedAt: string;
};

export function createEmptyStore(): LibraryVariableStore {
  return {
    profile: {},
    fills: {},
    templates: {},
    updatedAt: new Date().toISOString(),
  };
}

export function tokenStorageKey(raw: string): string {
  return normalizeVarToken(raw);
}

export function getTokenValue(
  raw: string,
  store: LibraryVariableStore,
  filePath?: string
): string | undefined {
  const key = tokenStorageKey(raw);
  const profileKey = resolveVariableKey(raw);

  if (profileKey && store.profile[profileKey]?.trim()) {
    return store.profile[profileKey]!.trim();
  }

  if (filePath) {
    const templateVal = store.templates[filePath]?.[key]?.trim();
    if (templateVal) return templateVal;
  }

  const globalVal = store.fills[key]?.trim();
  if (globalVal) return globalVal;

  return undefined;
}

export function applyAllVariables(
  content: string,
  store: LibraryVariableStore,
  filePath?: string
): string {
  let result = applyVariables(content, store.profile);

  result = applyTokenFills(result, store.fills);

  if (filePath && store.templates[filePath]) {
    result = applyTokenFills(result, store.templates[filePath]);
  }

  return result;
}

function applyTokenFills(
  content: string,
  fills: Record<string, string>
): string {
  if (!Object.keys(fills).length) return content;

  return content.replace(/\{\{([^}]+)\}\}/g, (full, raw: string) => {
    const token = raw.trim();
    const key = tokenStorageKey(token);
    const value = fills[key]?.trim();
    return value ? value : full;
  });
}

export function setTokenValue(
  store: LibraryVariableStore,
  raw: string,
  value: string,
  options: {
    filePath?: string;
    scope: "profile" | "global" | "template";
  }
): LibraryVariableStore {
  const trimmed = value.trim();
  const next: LibraryVariableStore = {
    profile: { ...store.profile },
    fills: { ...store.fills },
    templates: { ...store.templates },
    updatedAt: new Date().toISOString(),
  };

  const profileKey = resolveVariableKey(raw);
  const key = tokenStorageKey(raw);

  if (options.scope === "profile" && profileKey) {
    if (trimmed) next.profile[profileKey] = trimmed;
    else delete next.profile[profileKey];
    return next;
  }

  if (options.scope === "global") {
    if (trimmed) next.fills[key] = trimmed;
    else delete next.fills[key];
    return next;
  }

  if (options.scope === "template" && options.filePath) {
    const path = options.filePath;
    const templateMap = { ...(next.templates[path] ?? {}) };
    if (trimmed) templateMap[key] = trimmed;
    else delete templateMap[key];
    if (Object.keys(templateMap).length) next.templates[path] = templateMap;
    else delete next.templates[path];
    return next;
  }

  return next;
}

export function mergeStores(
  primary: LibraryVariableStore,
  secondary: LibraryVariableStore
): LibraryVariableStore {
  const templates: Record<string, Record<string, string>> = {
    ...secondary.templates,
  };
  for (const [path, map] of Object.entries(primary.templates)) {
    templates[path] = { ...secondary.templates[path], ...map };
  }

  return {
    profile: { ...secondary.profile, ...primary.profile },
    fills: { ...secondary.fills, ...primary.fills },
    templates,
    updatedAt:
      primary.updatedAt > secondary.updatedAt
        ? primary.updatedAt
        : secondary.updatedAt,
  };
}

export function getRemainingTokens(
  content: string,
  store: LibraryVariableStore,
  filePath?: string
): string[] {
  const applied = applyAllVariables(content, store, filePath);
  return extractVariableTokens(applied);
}

export function normalizeStore(raw: unknown): LibraryVariableStore {
  if (!raw || typeof raw !== "object") return createEmptyStore();

  const data = raw as Record<string, unknown>;

  // Legacy flat profile-only shape
  if (!("profile" in data) && !("fills" in data)) {
    const profile: VariableMap = {};
    for (const [k, v] of Object.entries(data)) {
      if (typeof v === "string" && v.trim()) {
        profile[k as VariableKey] = v.trim();
      }
    }
    return { profile, fills: {}, templates: {}, updatedAt: new Date().toISOString() };
  }

  return {
    profile: (data.profile as VariableMap) ?? {},
    fills: (data.fills as Record<string, string>) ?? {},
    templates: (data.templates as Record<string, Record<string, string>>) ?? {},
    updatedAt:
      typeof data.updatedAt === "string"
        ? data.updatedAt
        : new Date().toISOString(),
  };
}

export function countStoreFills(store: LibraryVariableStore): number {
  const profileCount = Object.values(store.profile).filter((v) => v?.trim()).length;
  const fillCount = Object.values(store.fills).filter((v) => v?.trim()).length;
  const templateCount = Object.values(store.templates).reduce(
    (n, m) => n + Object.values(m).filter((v) => v?.trim()).length,
    0
  );
  return profileCount + fillCount + templateCount;
}
