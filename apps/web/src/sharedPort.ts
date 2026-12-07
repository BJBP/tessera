/**
 * The real port of the organization's shared UI state: it reads and writes through
 * the server (GET/PUT /api/ui/state).
 * A stale revision (409) and a value the server refuses (422) are rejected as
 * `{ status }` / `{ status: 422, detail }` so the sync can reload the server's state
 * or show the reason instead of treating them as a broken connection.
 */
import { apiFetch, ApiError } from "./api.ts";
import type { SharedStatePort } from "./core/sharedSync";

export const sharedPort: SharedStatePort = {
  async load() {
    return apiFetch<{ items: Record<string, { value: string; revision: number }>; can_edit: boolean }>("/api/ui/state");
  },

  async save(key, value, revision) {
    try {
      const saved = await apiFetch<{ value: string; revision: number }>(
        `/api/ui/state/${encodeURIComponent(key)}`,
        { method: "PUT", body: JSON.stringify({ value, revision }) },
      );
      return saved.revision;
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
      if (error.status === 409) throw { status: 409 };
      if (error.status === 422) {
        // The server's body is JSON like {"detail": "..."}; keep a small, stable shape.
        let detail: { code?: string; message?: string } = { message: error.message };
        try {
          const parsed = JSON.parse(error.message) as { code?: string; detail?: string; message?: string };
          if (parsed !== null && typeof parsed === "object") {
            detail = { code: parsed.code, message: parsed.detail ?? parsed.message ?? error.message };
          }
        } catch { /* keep the raw body as the message */ }
        throw { status: 422, detail };
      }
      throw error;
    }
  },
};
