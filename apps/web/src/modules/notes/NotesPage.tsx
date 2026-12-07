/**
 * Notes page: the signed-in user's notes, kept on the server. Each person creates, edits and deletes only
 * their own notes; the server answers 404 for anybody else's.
 */
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../components/shared";
import { noteProblem, NOTE_MAX_LENGTH } from "./noteText";
import { createNote, deleteNote, listNotes, updateNote, type Note } from "./notesApi";

const AREA = "w-full min-h-[96px] rounded-xl border border-border bg-[color-mix(in_srgb,var(--color-surface)_80%,transparent)] px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none";

export default function NotesPage() {
  const { t, i18n } = useTranslation();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    let alive = true;
    listNotes()
      .then((data) => { if (alive) setNotes(data); })
      .catch(() => { if (alive) setError(true); });
    return () => { alive = false; };
  }, []);

  /** Runs a change and reloads the list from the server, so the page always shows what is saved. */
  const change = async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError(false);
    try {
      await action();
      setNotes(await listNotes());
      return true;
    } catch {
      setError(true);
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addNote = async () => {
    if (noteProblem(draft) !== null) return;
    if (await change(() => createNote(draft))) setDraft("");
  };

  const saveEdit = async (id: number) => {
    if (noteProblem(editText) !== null) return;
    if (await change(() => updateNote(id, editText))) setEditingId(null);
  };

  const removeNote = async (id: number) => {
    if (!window.confirm(t("notes.confirm_delete"))) return;
    await change(() => deleteNote(id));
  };

  const problemText = (text: string) => {
    const problem = noteProblem(text);
    if (problem === "empty") return t("notes.too_short");
    if (problem === "too_long") return t("notes.too_long", { max: NOTE_MAX_LENGTH });
    return "";
  };

  return (
    <div className="max-w-3xl flex flex-col gap-6">
      <div>
        <h2 className="text-xl font-bold">{t("notes.title")}</h2>
        <p className="text-sm text-muted-foreground mt-1">{t("notes.intro")}</p>
      </div>

      <section className="flex flex-col gap-2">
        <label htmlFor="note-draft" className="text-sm font-semibold">{t("notes.new_label")}</label>
        <textarea
          id="note-draft"
          className={AREA}
          value={draft}
          placeholder={t("notes.placeholder")}
          maxLength={NOTE_MAX_LENGTH + 1}
          onChange={(e) => setDraft(e.target.value)}
        />
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground tabular-nums">{draft.length}/{NOTE_MAX_LENGTH}</span>
          <span className="text-xs text-red-300 mr-auto">{draft !== "" ? problemText(draft) : ""}</span>
          <Button variant="primary" size="sm" disabled={busy || noteProblem(draft) !== null} onClick={addNote}>
            {t("notes.add")}
          </Button>
        </div>
      </section>

      {error && <p role="alert" className="text-sm text-red-300">{t("notes.error")}</p>}

      {notes === null && !error && <p className="text-sm text-muted-foreground">{t("notes.loading")}</p>}

      {notes !== null && notes.length === 0 && (
        <p className="text-sm text-muted-foreground border-2 border-dashed border-border rounded-2xl p-6 text-center">
          {t("notes.empty")}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {(notes ?? []).map((note) => (
          <li key={note.id} className="rounded-2xl border border-border bg-surface p-4 flex flex-col gap-3">
            {editingId === note.id ? (
              <>
                <textarea className={AREA} value={editText} aria-label={t("notes.edit")}
                  maxLength={NOTE_MAX_LENGTH + 1} onChange={(e) => setEditText(e.target.value)} />
                <div className="flex items-center gap-2">
                  <span className="text-xs text-red-300 mr-auto">{problemText(editText)}</span>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setEditingId(null)}>{t("notes.cancel")}</Button>
                  <Button variant="primary" size="sm" disabled={busy || noteProblem(editText) !== null} onClick={() => saveEdit(note.id)}>
                    {t("notes.save")}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm whitespace-pre-wrap break-words">{note.text}</p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground mr-auto">
                    {t("notes.updated", { date: new Date(note.updated_at).toLocaleString(i18n.language) })}
                  </span>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => { setEditText(note.text); setEditingId(note.id); }}>
                    {t("notes.edit")}
                  </Button>
                  <Button variant="destructive" size="sm" disabled={busy} onClick={() => removeNote(note.id)}>
                    {t("notes.delete")}
                  </Button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
