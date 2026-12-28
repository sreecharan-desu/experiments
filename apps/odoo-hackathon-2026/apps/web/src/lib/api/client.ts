import { API_BASE_URL, DEMO_MODE } from "../../constants";
import { demoRequest } from "../demo/handler";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  limit: number;
  offset: number;
};

function getAuthToken(): string | null {
  try {
    const raw = sessionStorage.getItem("transitops_auth");
    if (!raw) return null;
    const auth = JSON.parse(raw) as { token?: string };
    return auth.token ?? null;
  } catch {
    return null;
  }
}

function getHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra };
  const token = getAuthToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

async function parseError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof body.error === "string") return body.error;
  if (typeof body.message === "string") return body.message;
  if (typeof body.detail === "string") return body.detail;
  if (Array.isArray(body.detail)) {
    return body.detail
      .map((d: { loc?: unknown[]; msg?: string }) => {
        const loc = Array.isArray(d.loc) ? d.loc.filter((p) => p !== "body").join(".") : "field";
        return `${loc || "field"}: ${d.msg ?? "invalid"}`;
      })
      .join("; ");
  }
  return "Request failed";
}

/** Clear stored session on authentication failure */
function handleAuthFailure(status: number) {
  if (status === 401 || status === 403) {
    try {
      sessionStorage.removeItem("transitops_auth");
    } catch { /* ignore */ }
  }
}

export function withQuery(
  path: string,
  query: Record<string, string | number | boolean | undefined | null> = {},
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

async function request(path: string, init: RequestInit = {}): Promise<Response> {
  if (DEMO_MODE) {
    const formData = init.body instanceof FormData ? init.body : null;
    return demoRequest(init.method ?? "GET", path, {
      token: getAuthToken(),
      body: formData ? null : (init.body ?? null),
      formData,
    });
  }

  try {
    return await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: getHeaders((init.headers as Record<string, string> | undefined) ?? {}),
    });
  } catch {
    throw new ApiError(
      "Unable to reach the TransitOps API. Check the API URL and try again.",
      0,
    );
  }
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  return request(path, init);
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await request(path, { method: "GET" });
  if (!response.ok) {
    handleAuthFailure(response.status);
    throw new ApiError(await parseError(response), response.status);
  }
  return response.json() as Promise<T>;
}

/** Fetch a paginated list endpoint and return items (for dropdowns / analytics). */
export async function apiGetItems<T>(
  path: string,
  query: Record<string, string | number | undefined> = {},
): Promise<T[]> {
  const page = await apiGet<PaginatedResponse<T>>(withQuery(path, { limit: 100, offset: 0, ...query }));
  return page.items;
}

export async function apiPost<T>(path: string, payload: unknown): Promise<T> {
  const response = await request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    if (!path.includes("/auth/login")) handleAuthFailure(response.status);
    throw new ApiError(await parseError(response), response.status);
  }
  return response.json() as Promise<T>;
}

export async function apiPatch<T>(path: string, payload: unknown): Promise<T> {
  const response = await request(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
  return response.json() as Promise<T>;
}

export async function apiPostForm<T>(path: string, formData: FormData): Promise<T> {
  const response = await request(path, {
    method: "POST",
    body: formData,
  });
  if (!response.ok) {
    throw new ApiError(await parseError(response), response.status);
  }
  return response.json() as Promise<T>;
}
