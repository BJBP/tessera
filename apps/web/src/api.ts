import { getToken } from "./auth.ts";

/**
 * Call the server with relative routes (`/api/...`).
 * In development Vite's proxy forwards them to the server and in Docker the
 * web server (nginx) forwards them to the `server` service.
 * Adds the `Authorization: Bearer` header when a token is stored.
 *
 * A failed response throws `ApiError` with the HTTP `status` so the caller can
 * tell a wrong-password 401 from another problem. When `fetch` itself fails
 * (the server cannot be reached, no response at all), the original error is
 * thrown untouched.
 */
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(path, { ...init, headers });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new ApiError(body || `API error ${response.status}`, response.status);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return response.json();
}
