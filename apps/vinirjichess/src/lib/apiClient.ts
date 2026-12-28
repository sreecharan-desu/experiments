import { auth } from "@/lib/firebase/config";
import { DEMO_TOKEN, isDemoNoAuth } from "@/lib/demoMode";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * fetch() wrapper that attaches the current Firebase ID token (or demo token)
 * and unwraps the `{ error }` shape every API route uses for failures.
 */
export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth: needsAuth = true, headers, ...rest } = init;
  const finalHeaders = new Headers(headers);

  if (!finalHeaders.has("Content-Type") && rest.body) {
    finalHeaders.set("Content-Type", "application/json");
  }

  if (needsAuth) {
    if (isDemoNoAuth()) {
      finalHeaders.set("Authorization", `Bearer ${DEMO_TOKEN}`);
    } else {
      const user = auth?.currentUser;
      if (!user) throw new ApiError("You need to be signed in.", 401);
      finalHeaders.set("Authorization", `Bearer ${await user.getIdToken()}`);
    }
  }

  const res = await fetch(path, { ...rest, headers: finalHeaders });
  const text = await res.text();
  let payload: { error?: string } = {};
  if (text) {
    try {
      payload = JSON.parse(text) as { error?: string };
    } catch {
      throw new ApiError(
        res.ok
          ? "The server returned an unexpected response. Please try again."
          : "Something went wrong on the server. Please try again.",
        res.status || 500,
      );
    }
  }

  if (!res.ok) {
    throw new ApiError(payload?.error ?? `Request failed (${res.status})`, res.status);
  }
  return payload as T;
}

export function errorMessage(err: unknown, fallback = "Something went wrong.") {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}
