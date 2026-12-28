export const DB_UNAVAILABLE_MESSAGE =
  "Local database is not running. In the project folder run: npm run up — then try again.";

export function isDbConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;

  const code = (err as { code?: string }).code;
  if (code === "ECONNREFUSED" || code === "ENOTFOUND" || code === "NetworkingError") {
    return true;
  }

  if (err instanceof AggregateError) {
    return err.errors.some((nested) => isDbConnectionError(nested));
  }

  const message = (err as { message?: string }).message ?? "";
  return message.includes("ECONNREFUSED") || message.includes("connect ECONNREFUSED");
}

export function apiErrorResponse(err: unknown, fallback: string) {
  if (isDbConnectionError(err)) {
    return { message: DB_UNAVAILABLE_MESSAGE, status: 503 as const };
  }

  const message = err instanceof Error && err.message ? err.message : fallback;
  return { message, status: 500 as const };
}
