/** Canonical profile fields — fill once, used across all OS templates. */
export const VARIABLE_FIELDS = [
  {
    key: "your_name",
    label: "Your name",
    placeholder: "Sreecharan Desu",
    hint: "Signatures, proposals, contracts",
    aliases: ["your name", "your legal name"],
  },
  {
    key: "your_email",
    label: "Email",
    placeholder: "you@example.com",
    hint: "Invoices & contact blocks",
    aliases: ["your email"],
  },
  {
    key: "your_handle",
    label: "Social handle",
    placeholder: "@yourhandle",
    hint: "X / LinkedIn DMs",
    aliases: ["your handle"],
  },
  {
    key: "portfolio_link",
    label: "Portfolio or website",
    placeholder: "https://yoursite.com",
    hint: "Outreach signatures",
    aliases: ["portfolio link"],
  },
  {
    key: "your_service",
    label: "What you offer",
    placeholder: "Next.js development & landing pages",
    hint: "Cold outreach & positioning",
    aliases: ["your service"],
  },
  {
    key: "your_niche",
    label: "Industry / niche",
    placeholder: "SaaS startups & indie hackers",
    hint: "Default industry in templates",
    aliases: ["industry"],
  },
  {
    key: "your_upi",
    label: "UPI ID",
    placeholder: "you@upi",
    hint: "Invoice payment block",
    aliases: ["your upi"],
  },
  {
    key: "bank_name",
    label: "Bank name",
    placeholder: "HDFC Bank",
    aliases: ["bank name"],
  },
  {
    key: "bank_account",
    label: "Account number",
    placeholder: "XXXX1234",
    aliases: ["account"],
  },
  {
    key: "bank_ifsc",
    label: "IFSC code",
    placeholder: "HDFC0001234",
    aliases: ["ifsc"],
  },
  {
    key: "payment_link",
    label: "Payment link",
    placeholder: "https://razorpay.me/...",
    aliases: ["link", "razorpay link"],
  },
  {
    key: "payment_terms",
    label: "Payment terms",
    placeholder: "Net 7 · 50% upfront",
    aliases: ["payment terms — e.g. net 7"],
  },
] as const;

export type VariableKey = (typeof VARIABLE_FIELDS)[number]["key"];
export type VariableMap = Partial<Record<VariableKey, string>>;

const aliasToKey = new Map<string, VariableKey>();

for (const field of VARIABLE_FIELDS) {
  aliasToKey.set(normalizeVarToken(field.key), field.key);
  for (const alias of field.aliases) {
    aliasToKey.set(normalizeVarToken(alias), field.key);
  }
}

export function normalizeVarToken(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, " ");
}

export function resolveVariableKey(token: string): VariableKey | null {
  const normalized = normalizeVarToken(token);
  const underscored = normalized.replace(/\s+/g, "_");
  if (aliasToKey.has(normalized)) return aliasToKey.get(normalized)!;
  if (aliasToKey.has(underscored)) return aliasToKey.get(underscored)!;
  return null;
}

export function extractVariableTokens(content: string): string[] {
  const found = new Set<string>();
  for (const match of content.matchAll(/\{\{([^}]+)\}\}/g)) {
    found.add(match[1].trim());
  }
  return [...found];
}

export function applyVariables(content: string, variables: VariableMap): string {
  return content.replace(/\{\{([^}]+)\}\}/g, (full, raw: string) => {
    const token = raw.trim();
    const key = resolveVariableKey(token);
    if (key && variables[key]?.trim()) {
      return variables[key]!.trim();
    }
    return full;
  });
}

export function getProfileVariablesInContent(content: string): VariableKey[] {
  const keys = new Set<VariableKey>();
  for (const token of extractVariableTokens(content)) {
    const key = resolveVariableKey(token);
    if (key) keys.add(key);
  }
  return [...keys];
}

export function getUnfilledProfileVariables(
  content: string,
  variables: VariableMap
): VariableKey[] {
  return getProfileVariablesInContent(content).filter(
    (key) => !variables[key]?.trim()
  );
}

export function getRemainingPlaceholders(
  content: string,
  variables: VariableMap
): string[] {
  const applied = applyVariables(content, variables);
  return extractVariableTokens(applied);
}

export function countFilledVariables(variables: VariableMap): number {
  return VARIABLE_FIELDS.filter((f) => variables[f.key]?.trim()).length;
}

export const EMPTY_VARIABLES: VariableMap = {};
