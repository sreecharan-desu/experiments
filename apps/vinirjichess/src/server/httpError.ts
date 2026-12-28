/** Shared HTTP error type. Lives outside `auth.ts` so services can throw it
 * without creating a UserService ↔ auth circular import (that crash returns
 * an HTML 500 page, which the client then fails to parse as JSON). */
export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
