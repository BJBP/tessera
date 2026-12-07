/** Notes of the signed-in user, through the server (GET/POST /api/notes, PUT/DELETE /api/notes/{id}). */
import { apiFetch } from "../../api.ts";

export interface Note {
  id: number;
  text: string;
  created_at: string;
  updated_at: string;
}

export function listNotes(): Promise<Note[]> {
  return apiFetch<Note[]>("/api/notes");
}

export function createNote(text: string): Promise<Note> {
  return apiFetch<Note>("/api/notes", { method: "POST", body: JSON.stringify({ text }) });
}

export function updateNote(id: number, text: string): Promise<Note> {
  return apiFetch<Note>(`/api/notes/${id}`, { method: "PUT", body: JSON.stringify({ text }) });
}

export function deleteNote(id: number): Promise<void> {
  return apiFetch<void>(`/api/notes/${id}`, { method: "DELETE" });
}
