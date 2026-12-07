/** HTML blocks through the server (/api/html-blocks) and the data sources a block may ask for. */
import { apiFetch, ApiError } from "../api.ts";
import { listNotes } from "../modules/notes/notesApi.ts";
import type { ReadableSource } from "../core/htmlBlocks.ts";

export interface HtmlBlock {
  id: number;
  name: string;
  html: string;
  /** Sources the block declares it reads (`tessera-reads`), checked by the server. */
  reads: string[];
}

export interface HtmlBlockInput {
  name: string;
  html: string;
}

export const listHtmlBlocks = () => apiFetch<HtmlBlock[]>("/api/html-blocks");

export const createHtmlBlock = (input: HtmlBlockInput) =>
  apiFetch<HtmlBlock>("/api/html-blocks", { method: "POST", body: JSON.stringify(input) });

export const updateHtmlBlock = (id: number, input: HtmlBlockInput) =>
  apiFetch<HtmlBlock>(`/api/html-blocks/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const deleteHtmlBlock = (id: number) => apiFetch<void>(`/api/html-blocks/${id}`, { method: "DELETE" });

/** The code the server gives in `detail` (e.g. "name_length"), or "network" when the server did not answer. */
export function errorCode(error: unknown): string {
  if (error instanceof ApiError) {
    try {
      const detail = (JSON.parse(error.message) as { detail?: unknown }).detail;
      if (typeof detail === "string") return detail;
    } catch {
      // The body was not JSON: fall through to the generic code.
    }
    return "server";
  }
  return "network";
}

/** What each source answers. `samples` is the sales sample; `notes` only has the signed-in user's notes. */
export const SOURCE_LOADERS: Record<ReadableSource, () => Promise<unknown[]>> = {
  samples: () => apiFetch<unknown[]>("/api/samples/sales"),
  notes: () => listNotes(),
};
