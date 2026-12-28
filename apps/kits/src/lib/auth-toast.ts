export const SESSION_LOGGED_OUT_KEY = "kits:session-logged-out";

export function queueSessionLoggedOutToast() {
  if (typeof window !== "undefined") {
    sessionStorage.setItem(SESSION_LOGGED_OUT_KEY, "1");
  }
}

export function isAccessDeniedError(message: string) {
  return message === "no_access" || message === "Access denied";
}
