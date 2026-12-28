const STORAGE_KEY = "abc-pending-invite";

function canUseStorage() {
  return typeof window !== "undefined";
}

export function rememberPendingInvite(code: string) {
  if (!canUseStorage()) return;
  const normalised = code.trim().toUpperCase();
  if (!normalised) return;
  try {
    sessionStorage.setItem(STORAGE_KEY, normalised);
  } catch {
    /* private mode */
  }
}

export function pendingInviteCode(): string | null {
  if (!canUseStorage()) return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)?.trim().toUpperCase();
    return raw || null;
  } catch {
    return null;
  }
}

export function pendingInvitePath(): string | null {
  const code = pendingInviteCode();
  return code ? `/join/${code}` : null;
}

export function clearPendingInvite() {
  if (!canUseStorage()) return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* private mode */
  }
}
