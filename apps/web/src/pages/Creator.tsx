/**
 * Creator (/creator, administrators only): creates, changes and deletes the organization's HTML blocks. The draft
 * has a preview that runs the block as it will look on a screen. Everyone else sees a short message instead.
 */
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../session";
import Button from "../components/shared/Button";
import HtmlBlockFrame from "../htmlBlocks/HtmlBlockFrame";
import { createHtmlBlock, deleteHtmlBlock, errorCode, updateHtmlBlock, type HtmlBlock } from "../htmlBlocks/api.ts";
import { useHtmlBlocks } from "../htmlBlocks/useHtmlBlocks";
import { EXAMPLE_BLOCK, MAX_BLOCK_BYTES, MAX_NAME_LENGTH, declaredReads } from "../core/htmlBlocks.ts";

interface Draft {
  /** Id of the block being edited; null for a new block. */
  id: number | null;
  name: string;
  html: string;
}

interface Preview {
  html: string;
  /** Changes on every preview so the frame loads again even when the HTML is the same. */
  version: number;
}

const EMPTY_DRAFT: Draft = { id: null, name: "", html: "" };

/** Text for each code the server or the request gives; any other code shows the generic text. */
const ERROR_KEYS: Record<string, string> = {
  session: "html_blocks.error.session",
  admin_only: "html_blocks.error.admin_only",
  not_found: "html_blocks.error.not_found",
  name_length: "html_blocks.error.name_length",
  empty: "html_blocks.error.empty",
  too_big: "html_blocks.error.too_big",
  nul: "html_blocks.error.nul",
  reads_repeated_tag: "html_blocks.error.reads_repeated_tag",
  reads_unknown_source: "html_blocks.error.reads_unknown_source",
  reads_duplicate: "html_blocks.error.reads_duplicate",
  network: "html_blocks.error.network",
};

const FIELD = "min-h-[44px] w-full rounded-lg border border-border bg-surface-2 px-3 py-2 text-foreground";
const CAPTION = "text-xs text-muted-foreground";

export default function Creator() {
  const { t } = useTranslation();
  const { user } = useSession();
  const { items, loading, failed, reload } = useHtmlBlocks();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user?.role !== "admin") {
    return <p className="text-sm text-muted-foreground">{t("creator.admin_only")}</p>;
  }

  const name = draft.name.trim();
  const nameOk = name.length >= 1 && name.length <= MAX_NAME_LENGTH;
  const htmlOk = draft.html.trim().length > 0 && new TextEncoder().encode(draft.html).length <= MAX_BLOCK_BYTES;
  const canSave = nameOk && htmlOk && !busy;

  function showPreview(html: string) {
    setPreview((current) => ({ html, version: (current?.version ?? 0) + 1 }));
  }

  function startNew() {
    setDraft(EMPTY_DRAFT);
    setPreview(null);
    setSaved(false);
    setError(null);
  }

  function startEdit(block: HtmlBlock) {
    setDraft({ id: block.id, name: block.name, html: block.html });
    showPreview(block.html);
    setSaved(false);
    setError(null);
  }

  function loadExample() {
    setDraft((current) => ({
      ...current,
      name: current.name.trim() ? current.name : t("creator.example_name"),
      html: EXAMPLE_BLOCK,
    }));
    setSaved(false);
    setError(null);
  }

  async function save() {
    setBusy(true);
    setSaved(false);
    setError(null);
    const input = { name, html: draft.html };
    try {
      const block = draft.id == null ? await createHtmlBlock(input) : await updateHtmlBlock(draft.id, input);
      setDraft({ id: block.id, name: block.name, html: block.html });
      showPreview(block.html);
      setSaved(true);
      reload();
    } catch (e) {
      setError(errorCode(e));
    } finally {
      setBusy(false);
    }
  }

  async function remove(block: HtmlBlock) {
    if (!window.confirm(t("creator.confirm_delete", { name: block.name }))) return;
    setError(null);
    try {
      await deleteHtmlBlock(block.id);
      if (draft.id === block.id) startNew();
      reload();
    } catch (e) {
      setError(errorCode(e));
    }
  }

  return (
    <div className="grid gap-6 max-w-5xl min-w-0">
      <header className="grid gap-1">
        <h1 className="text-xl font-semibold">{t("creator.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("creator.intro")}</p>
      </header>

      {error && <p role="alert" className="text-sm text-red-400">{t(ERROR_KEYS[error] ?? "html_blocks.error.server")}</p>}

      <section aria-labelledby="creator-list" className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="creator-list" className="mr-auto text-base font-semibold">{t("creator.list")}</h2>
          <Button variant="secondary" onClick={startNew}>{t("creator.new")}</Button>
        </div>
        {loading && <p role="status" className="text-sm text-muted-foreground">{t("creator.loading")}</p>}
        {!loading && failed && <p role="alert" className="text-sm text-red-400">{t("html_blocks.error.network")}</p>}
        {!loading && !failed && items.length === 0 && <p className="text-sm text-muted-foreground">{t("creator.none")}</p>}
        <ul className="grid gap-2">
          {items.map((block) => (
            <li key={block.id} className="flex flex-wrap items-center gap-2 min-w-0 rounded-xl border border-border bg-surface-2 p-3">
              <span className="mr-auto min-w-0 break-words font-medium">{block.name}</span>
              <span className={CAPTION}>
                {block.reads.length > 0 ? t("creator.reads", { list: block.reads.join(", ") }) : t("creator.reads_none")}
              </span>
              <Button size="sm" variant="secondary" onClick={() => startEdit(block)}>{t("creator.edit")}</Button>
              <Button size="sm" variant="destructive" onClick={() => remove(block)}>{t("creator.delete")}</Button>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="creator-form" className="grid gap-3 rounded-2xl border border-border bg-surface p-4">
        <h2 id="creator-form" className="text-base font-semibold">
          {draft.id == null ? t("creator.form_new") : t("creator.form_edit")}
        </h2>
        <label className="grid gap-1.5">
          <span className="text-sm text-muted-foreground">{t("creator.name")}</span>
          <input type="text" value={draft.name} maxLength={MAX_NAME_LENGTH} className={FIELD}
            onChange={(e) => setDraft((current) => ({ ...current, name: e.target.value }))} />
          <span className={CAPTION}>{t("creator.name_hint", { max: MAX_NAME_LENGTH })}</span>
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm text-muted-foreground">{t("creator.html")}</span>
          <textarea value={draft.html} rows={14} spellCheck={false}
            className={`${FIELD} min-h-[280px] font-mono text-sm`}
            onChange={(e) => setDraft((current) => ({ ...current, html: e.target.value }))} />
          <span className={CAPTION}>{t("creator.html_hint")}</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={loadExample}>{t("creator.example")}</Button>
          <Button variant="secondary" disabled={!htmlOk} onClick={() => showPreview(draft.html)}>{t("creator.refresh_preview")}</Button>
          <Button variant="primary" className="ml-auto" disabled={!canSave} onClick={save}>{t("creator.save")}</Button>
        </div>
        {saved && <p role="status" className="text-sm text-emerald-400">{t("creator.saved")}</p>}
      </section>

      <section aria-labelledby="creator-preview" className="grid gap-2 min-w-0">
        <h2 id="creator-preview" className="text-base font-semibold">{t("creator.preview")}</h2>
        {preview ? (
          <HtmlBlockFrame key={preview.version} html={preview.html} reads={declaredReads(preview.html)}
            title={t("creator.preview")} height={240} />
        ) : (
          <p className="text-sm text-muted-foreground">{t("creator.preview_empty")}</p>
        )}
      </section>

      <details className="rounded-2xl border border-border bg-surface p-4 text-sm">
        <summary className="cursor-pointer font-semibold">{t("creator.help.title")}</summary>
        <ul className="mt-3 grid gap-2 list-disc pl-5 text-muted-foreground">
          <li>{t("creator.help.can")}</li>
          <li>{t("creator.help.cannot")}</li>
          <li>{t("creator.help.reads")} <code>{'<meta name="tessera-reads" content="samples,notes">'}</code></li>
          <li>{t("creator.help.sources")}</li>
          <li>
            {t("creator.help.ask")}
            <pre className="mt-1 overflow-x-auto rounded-lg bg-surface-2 p-2 text-xs text-foreground">
              {'parent.postMessage({ type: "tessera:read", source: "samples", id: 1 }, "*");'}
            </pre>
          </li>
          <li>{t("creator.help.reply")}</li>
        </ul>
      </details>
    </div>
  );
}
