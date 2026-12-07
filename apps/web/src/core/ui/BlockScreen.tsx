/**
 * A block screen, mobile first: the blocks in order, one column on a phone and automatic columns when wider
 * (core/screenLayout.ts). ✏ edits with big ↑ ↓ ⚙ ✕ buttons (and drag and drop on wide screens), «+ Añadir bloque»
 * and «Restablecer»; «Listo» saves. Each person's arrangement is kept in this browser; without one, the
 * organization's (set by an administrator with «Guardar para la organización»), and without that, the screen's default.
 */
import { Suspense, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ComponentType } from '../types';

/** The core's component type returns `unknown`; cast to this at render sites so JSX accepts it. */
type UiComponent<P> = (props: P) => ReactNode;
import { Button, Modal } from '../../components/shared';
import {
  addEntry, baseOf, columnsFor, effectiveHeight, heightAllowed, moveBefore, moveEntry, newInstanceId, parseScreen,
  removeEntry, setEntrySettings, setHeight, setSpan, spansFor, usedIds, INSTANCE_SEP,
  isScreenEntry, screenTitleHidden, setScreenTitleHidden, setTitleHidden,
  GAP, HEIGHT_PX, HEIGHTS, SPANS, type BlockSettings, type Height, type ScreenEntry, type Span,
} from '../screenLayout';
import { blocksOnTop } from '../screenBackground';
import { UiContext, useDevice, useUi } from './context';
import type { UiStore } from './uiStore';
import BackgroundLayer from './BackgroundLayer';
import BackgroundSettings from './BackgroundSettings';
import BlockPicker from './BlockPicker';
import BlockOptions from './BlockOptions';
import type { OptionSpec } from '../settingsSchema';

/** A block ready to draw: its label is already translated (a user's HTML module keeps its own name). */
export interface ScreenBlock {
  id: string;
  label: string;
  description?: string;
  minHeight?: 's' | 'm' | 'l';
  /** Can be added several times (each copy has its own id and settings). */
  multiple?: boolean;
  /** Group name in the picker (already translated); the user's own blocks go last. */
  group: string;
  /** Extra words to find it by (already translated), separated by commas. */
  keywords: string;
  /** Declarative options (⚙), drawn with OptionField when there is no `Settings`. */
  options?: OptionSpec[];
  /** Data sources it reads ('notes', 'samples'…), shown in the picker. */
  reads?: string[];
  /** Set on the user's own blocks («My blocks»): drawn with an «HTML» tag. */
  format?: 'html';
  /** True for the user's own blocks (grouped last, with «Reads: …» and «HTML» tags). */
  mine?: boolean;
  /** Draws the block with this copy's settings. */
  Component: ComponentType<{ settings?: BlockSettings }>;
  /** The copy's own options (⚙). */
  Settings?: ComponentType<{ value: BlockSettings; onChange: (patch: BlockSettings) => void }>;
}

/** Trailing " n" for a copy id ('hello.text~2' → ' 2'); empty for a base id. */
const copySuffix = (id: string) => {
  const at = id.indexOf(INSTANCE_SEP);
  return at < 0 ? '' : ` ${id.slice(at + 1)}`;
};

interface Props {
  /** Where the person's arrangement is kept: tessera:screen:<screenId>; the organization's is `screen:<screenId>`. */
  screenId: string;
  title: string;
  defaults: ScreenEntry[];
  blocks: ScreenBlock[];
  /** The organization's arrangement, if an administrator saved one. */
  org?: ScreenEntry[] | null;
  /** Shows «Save for the organization» while editing (administrators). */
  onSaveOrg?: (entries: ScreenEntry[]) => void;
  /** Some blocks are still loading (e.g. the user's HTML modules): unknown blocks wait instead of showing as gone. */
  loading?: boolean;
  /** Extra buttons in the header, before ✏. */
  actions?: ReactNode;
  /** Store to register this screen's editor on. Defaults to the UiContext store; pages outside a provider
   *  (classic interface) pass the catalog's `uiStore` explicitly. */
  uiStore?: UiStore;
  /** Form to create one of the user's own blocks («+ New block»); when given, the picker offers it. */
  NewBlock?: ComponentType<{ onCreated: (blockId: string) => void; onCancel: () => void }>;
}

const noSubscribe = () => () => {};
const keyOf = (id: string) => `tessera:screen:${id}`;
const TAP = 'min-h-[44px] min-w-[44px]';
const same = (a: ScreenEntry[], b: ScreenEntry[]) => JSON.stringify(a) === JSON.stringify(b);

function readPersonal(screenId: string): ScreenEntry[] | null {
  try { return parseScreen(localStorage.getItem(keyOf(screenId))); } catch { return null; }
}
function writePersonal(screenId: string, entries: ScreenEntry[] | null) {
  try {
    if (entries) localStorage.setItem(keyOf(screenId), JSON.stringify(entries));
    else localStorage.removeItem(keyOf(screenId));
  } catch { /* storage unavailable: not kept */ }
}

export default function BlockScreen({ screenId, title, defaults, blocks, org, onSaveOrg, loading = false, actions, uiStore, NewBlock }: Props) {
  const { t } = useTranslation();
  const [personal, setPersonal] = useState<ScreenEntry[] | null>(() => readPersonal(screenId));
  const [draft, setDraft] = useState<ScreenEntry[] | null>(null);
  const [sheet, setSheet] = useState<null | 'add' | { gear: string }>(null);
  const [showNew, setShowNew] = useState(false);
  const [note, setNote] = useState('');
  const [dragging, setDragging] = useState<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(1);
  const [fullPx, setFullPx] = useState(480);

  // Columns follow the real width of the screen (rotating a tablet, opening the side bar…); «Full screen» is
  // what is left of the window below the top of the grid.
  useLayoutEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      setCols(columnsFor(el.clientWidth));
      // Measure up to the bottom of the scrolling area, not the window: an app bar below it (phone) is not covered.
      const area = scrollArea(el);
      const top = el.getBoundingClientRect().top + (area?.scrollTop ?? 0);
      const bottom = area ? area.getBoundingClientRect().bottom : window.innerHeight;
      setFullPx(Math.max(300, Math.round(bottom - top - 16)));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, []);
  useEffect(() => {
    const id = note ? setTimeout(() => setNote(''), 2000) : undefined;
    return () => clearTimeout(id);
  }, [note]);

  const base = org ?? defaults;
  const saved = personal ?? base;
  // Let the frame editor (BlockLayout) know this screen can be edited, so its ✏ can ask screen-vs-frame first.
  // The store comes from the prop when the page is outside a UiContext provider (classic interface), else the context.
  const contextStore = useContext(UiContext);
  const store = uiStore ?? contextStore;
  /** Only an administrator may save the organization's arrangement of this screen. */
  const canEdit = useUi((s) => s.shared.canEdit);
  const savedRef = useRef(saved);
  savedRef.current = saved;
  useEffect(() => {
    if (!store) return;
    const open = () => setDraft(savedRef.current);
    store.getState().setScreenEditor(open);
    return () => { store.getState().setScreenEditor(null); };
  }, [store]);
  const editing = draft !== null;
  const entries = draft ?? saved;
  const byId = useMemo(() => new Map(blocks.map((b) => [b.id, b])), [blocks]);
  // A block id may be a copy ('hello.text~2'); the block it draws is its base ('hello.text').
  const blockOf = (id: string) => byId.get(baseOf(id));
  // A block that no longer exists (its module was turned off) is skipped, but stays stored so it comes back with its
  // module. While loading it keeps its place; while editing it shows, so it can be removed.
  // Blocks that sit on top of a background are drawn by the background itself, not as loose screen blocks.
  const onTop = new Set(entries.flatMap((e) => (e.anchors ? blocksOnTop(e.anchors) : [])));
  const shown = entries.filter((e) => !isScreenEntry(e) && !onTop.has(e.block) && (blockOf(e.block) || loading || editing));
  const titleHidden = screenTitleHidden(entries);
  // On a phone inside the block interface, ✏ lives in «More» (navigation); elsewhere it stays on the screen.
  const device = useDevice();
  const menuShown = useSyncExternalStore(store ? store.subscribe : noSubscribe, () => store?.getState().editInMenu ?? false);
  const editInMenu = menuShown && device === 'mobile';
  const spans = spansFor(shown, cols);
  // The DOM order never changes (by block id); CSS `order` sets the visible order. Moving an <iframe> in the DOM
  // reloads it, and an HTML module frame takes a second load as a failure.
  const domOrder = shown.map((e, i) => ({ e, i })).sort((a, b) => (a.e.block < b.e.block ? -1 : a.e.block > b.e.block ? 1 : 0));

  const keepPersonal = (next: ScreenEntry[] | null) => { setPersonal(next); writePersonal(screenId, next); };
  // Back to the organization's arrangement: nothing personal is kept, so later changes of the organization show.
  const savePersonal = (next: ScreenEntry[]) => keepPersonal(same(next, base) ? null : next);
  const change = (fn: (e: ScreenEntry[]) => ScreenEntry[]) => (editing ? setDraft((d) => fn(d ?? saved)) : savePersonal(fn(saved)));
  const finish = () => { if (draft) savePersonal(draft); setDraft(null); setNote(t('block_ui.screen.saved')); };
  const saveForAll = () => { if (!draft || !onSaveOrg) return; onSaveOrg(draft); keepPersonal(null); setDraft(null); setNote(t('block_ui.screen.org_saved')); };
  // The visible name: the copy's own label if it has one, else the block name plus " n" for a copy.
  const nameOf = (e: ScreenEntry) => {
    const base = blockOf(e.block)?.label ?? t('block_ui.screen.missing_name');
    return e.settings?.['label'] ?? `${base}${copySuffix(e.block)}`;
  };
  const spanName = (s: Span) => t(`block_ui.screen.span_${s}`);
  const heightName = (h: Height) => t(`block_ui.screen.h_${h}`);
  const px = (e: ScreenEntry): number | undefined => {
    const h = effectiveHeight(e.height, blockOf(e.block)?.minHeight, e.bg === true);
    return h === 'auto' ? undefined : h === 'full' ? fullPx : HEIGHT_PX[h];
  };
  const gearEntry = sheet && typeof sheet === 'object' ? entries.find((e) => e.block === sheet.gear) : undefined;
  const gearBlock = gearEntry ? blockOf(gearEntry.block) : undefined;
  const gearMin = gearBlock?.minHeight;
  const GearSettings = gearBlock ? gearBlock.Settings as unknown as UiComponent<{ value: BlockSettings; onChange: (patch: BlockSettings) => void }> : undefined;
  // A block with `multiple` is always offered; the others only when they are not on the screen yet.
  const used = new Set(usedIds(entries));
  const free = blocks.filter((b) => b.multiple || !used.has(b.id));
  // Adds a block; a `multiple` block gets a fresh copy id so it can be added again.
  const addBlock = (x: ScreenEntry[], b: ScreenBlock) => addEntry(x, b.multiple ? newInstanceId(b.id, usedIds(x)) : b.id);
  const canDrag = editing && cols > 1;
  const NewBlockComp = NewBlock ? NewBlock as unknown as UiComponent<{ onCreated: (blockId: string) => void; onCancel: () => void }> : undefined;

  return (
    <div className="relative flex flex-col min-h-full">
      {(editing || !titleHidden) ? (
        <header className="flex items-center gap-2 px-3 sm:px-4 py-3 border-b border-[var(--color-border)]">
          <h1 className={`text-lg font-semibold mr-auto min-w-0 truncate ${titleHidden ? 'opacity-50' : ''}`}>
            {title}{titleHidden && <span className="text-xs font-normal"> {t('block_ui.screen.title_hidden')}</span>}
          </h1>
          {!editing && actions}
          {editing && (
            <Button variant="secondary" className={TAP} aria-pressed={!titleHidden}
              onClick={() => change((x) => setScreenTitleHidden(x, !titleHidden))}>
              {t(titleHidden ? 'block_ui.screen.show_screen_title' : 'block_ui.screen.hide_screen_title')}
            </Button>
          )}
          {editing
            ? <Button className={TAP} onClick={finish}>{t('block_ui.screen.done')}</Button>
            : !editInMenu && <Button variant="secondary" size="icon" className={TAP} aria-label={t('block_ui.screen.edit')} title={t('block_ui.screen.edit')} onClick={() => setDraft(saved)}>✏</Button>}
        </header>
      ) : !editInMenu && (
        // Title hidden: ✏ stays reachable as a small button in the corner.
        <Button variant="secondary" size="icon" className={`${TAP} absolute top-2 right-2 z-10 opacity-80`} aria-label={t('block_ui.screen.edit')} title={t('block_ui.screen.edit')} onClick={() => setDraft(saved)}>✏</Button>
      )}

      <div className="p-3 sm:p-4 flex-1">
        {editing && <p className="text-xs text-muted-foreground mb-3">{t(onSaveOrg ? 'block_ui.screen.only_you_admin' : 'block_ui.screen.only_you')}{canDrag ? ` ${t('block_ui.screen.drag_hint')}` : ''}</p>}
        <div ref={gridRef} data-screen-grid className="grid" style={{ gap: GAP, gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          {shown.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-10 border-2 border-dashed border-[var(--color-border)] rounded-2xl" style={{ gridColumn: '1 / -1' }}>
              {loading ? t('block_ui.screen.loading') : t('block_ui.screen.empty')}</p>
          )}
          {domOrder.map(({ e, i }) => {
            const block = blockOf(e.block);
            const name = nameOf(e);
            const Block = block ? block.Component as unknown as UiComponent<{ settings?: BlockSettings }> : undefined;
            return (
              <section key={e.block} data-block={e.block} data-pos={i}
                style={{ gridColumn: `span ${spans[i]}`, order: i, height: px(e) }}
                draggable={canDrag}
                onDragStart={canDrag ? (ev) => { setDragging(e.block); ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', e.block); } : undefined}
                onDragOver={canDrag ? (ev) => { if (dragging && dragging !== e.block) ev.preventDefault(); } : undefined}
                onDrop={canDrag ? (ev) => { ev.preventDefault(); const from = dragging ?? ev.dataTransfer.getData('text/plain'); if (from) change((x) => moveBefore(x, from, e.block)); setDragging(null); } : undefined}
                onDragEnd={canDrag ? () => setDragging(null) : undefined}
                className={`flex flex-col min-w-0 rounded-2xl border bg-[var(--color-surface)] overflow-hidden ${editing ? 'border-dashed border-[var(--color-primary)]' : 'border-[var(--color-border)]'} ${dragging === e.block ? 'opacity-50' : ''}`}>
                {(editing || !e.hideTitle) && (
                  <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--color-border)]">
                    {canDrag && <span aria-hidden className="cursor-grab text-muted-foreground" title={t('block_ui.screen.drag', { name })}>⠿</span>}
                    <h2 className={`text-sm font-semibold mr-auto min-w-0 truncate ${e.hideTitle ? 'opacity-50' : ''}`}>
                      {name}{e.hideTitle && <span className="text-xs font-normal"> {t('block_ui.screen.title_hidden')}</span>}
                    </h2>
                    {e.span !== 1 && cols > 1 && <span className="text-[11px] text-muted-foreground border border-[var(--color-border)] rounded-full px-2 py-0.5">{spanName(e.span)}</span>}
                  </div>
                )}
                {e.bg ? (
                  <div className="flex-1 min-h-0">
                    <BackgroundLayer entry={e} byId={byId} phone={cols === 1} />
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 overflow-auto p-3">
                    {block && Block ? (
                      <Suspense fallback={<p className="text-sm text-muted-foreground">{t('block_ui.screen.loading')}</p>}>
                        <Block settings={e.settings} />
                      </Suspense>
                    ) : (
                      <p className="text-sm text-muted-foreground">{loading ? t('block_ui.screen.loading') : t('block_ui.screen.missing')}</p>
                    )}
                  </div>
                )}
                {editing && (
                  <div className="flex items-center gap-2 px-3 py-2 border-t border-dashed border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
                    <Button variant="secondary" size="icon" className={TAP} disabled={i === 0} aria-label={t('block_ui.screen.up', { name })} onClick={() => change((x) => moveEntry(x, x.findIndex((y) => y.block === e.block), -1))}>↑</Button>
                    <Button variant="secondary" size="icon" className={TAP} disabled={i === shown.length - 1} aria-label={t('block_ui.screen.down', { name })} onClick={() => change((x) => moveEntry(x, x.findIndex((y) => y.block === e.block), 1))}>↓</Button>
                    <Button variant="secondary" size="icon" className={TAP} aria-label={t('block_ui.screen.options', { name })} onClick={() => setSheet({ gear: e.block })}>⚙</Button>
                    <Button variant="secondary" size="icon" className={`${TAP} ml-auto`} aria-label={t('block_ui.screen.remove', { name })} onClick={() => { change((x) => removeEntry(x, e.block)); setNote(t('block_ui.screen.removed', { name })); }}>✕</Button>
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {editing && (
          <div className="grid gap-2 mt-3 sm:max-w-md">
            <Button variant="secondary" className={TAP} onClick={() => setSheet('add')}>{t('block_ui.screen.add')}</Button>
            <Button variant="ghost" className={TAP} onClick={() => { setDraft(base); setNote(t('block_ui.screen.reset_done')); }}>{t('block_ui.screen.reset')}</Button>
            {onSaveOrg && canEdit && <Button variant="secondary" className={TAP} onClick={saveForAll}>{t('block_ui.screen.save_org')}</Button>}
          </div>
        )}
      </div>

      {note && <div role="status" className="fixed left-1/2 -translate-x-1/2 bottom-4 z-50 px-4 py-2 rounded-xl text-sm bg-[var(--color-surface-elevated)] border border-[var(--color-primary)]">{note}</div>}

      <Modal open={sheet === 'add'} onClose={() => setSheet(null)} title={t('block_ui.screen.add_title')} size="md">
        <div className="p-3">
          {free.length === 0 && !loading
            ? <p className="text-sm text-muted-foreground">{t('block_ui.screen.none_left')}</p>
            : <BlockPicker blocks={free} loading={loading}
                onPick={(b) => { change((x) => addBlock(x, b)); setSheet(null); setNote(t('block_ui.screen.added', { name: b.label })); }}
                onNew={NewBlock ? () => setShowNew(true) : undefined} />}
        </div>
      </Modal>

      {NewBlockComp && (
        <Modal open={showNew} onClose={() => setShowNew(false)} title={t('block_ui.screen.new_block')} size="md">
          <div className="p-3">
            <NewBlockComp onCancel={() => setShowNew(false)} onCreated={(blockId) => {
              change((x) => addEntry(x, blockId));
              setShowNew(false);
              setSheet(null);
              setNote(t('block_ui.screen.added', { name: blockId }));
            }} />
          </div>
        </Modal>
      )}

      <Modal open={!!gearEntry} onClose={() => setSheet(null)} title={gearEntry ? nameOf(gearEntry) : ''} size="md"
        contentClassName="px-4 sm:px-6 py-4">
        {gearEntry && (
          <div className="grid gap-2">
            <p className="text-sm font-medium">{t('block_ui.screen.width')}</p>
            <p className="text-xs text-muted-foreground">{t('block_ui.screen.width_hint')}</p>
            {SPANS.map((s) => (
              <Choice key={String(s)} data={{ 'data-span': String(s) }} on={gearEntry.span === s} title={spanName(s)} hint={t(`block_ui.screen.span_${s}_desc`)}
                onClick={() => change((x) => setSpan(x, gearEntry.block, s))} />
            ))}
            <p className="text-sm font-medium mt-2">{t('block_ui.screen.height')}</p>
            {HEIGHTS.map((h) => {
              const ok = heightAllowed(h, gearMin, gearEntry.bg === true);
              return (
                <Choice key={h} data={{ 'data-height': h }} disabled={!ok} on={effectiveHeight(gearEntry.height, gearMin, gearEntry.bg === true) === h} title={heightName(h)}
                  hint={ok ? t(`block_ui.screen.h_${h}_desc`) : t('block_ui.screen.min_reason', { min: heightName(gearMin ?? 'auto') })}
                  onClick={() => change((x) => setHeight(x, gearEntry.block, h))} />
              );
            })}
            <p className="text-sm font-medium mt-2">{t('block_ui.screen.block_title')}</p>
            <Choice data={{ 'data-title': 'shown' }} on={!gearEntry.hideTitle} title={t('block_ui.screen.show_title')}
              hint={t(gearEntry.hideTitle ? 'block_ui.screen.show_title_off' : 'block_ui.screen.show_title_on')}
              onClick={() => change((x) => setTitleHidden(x, gearEntry.block, !gearEntry.hideTitle))} />
            <BackgroundSettings entry={gearEntry} free={free} byId={byId} canBeBackground={!onTop.has(gearEntry.block)} change={change} NewBlock={NewBlockComp} />
            {gearBlock && GearSettings ? (
              <Suspense fallback={<p className="text-sm text-muted-foreground">{t('block_ui.screen.loading')}</p>}>
                <GearSettings value={gearEntry.settings ?? {}}
                  onChange={(patch) => change((x) => setEntrySettings(x, gearEntry.block, patch))} />
              </Suspense>
            ) : null}
            {!gearBlock?.Settings && gearBlock?.options && gearBlock.options.length > 0 && (
              <BlockOptions options={gearBlock.options} value={gearEntry.settings ?? {}}
                onChange={(patch) => change((x) => setEntrySettings(x, gearEntry.block, patch))} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Choice({ on, title, hint, disabled, onClick, data }: { on: boolean; title: string; hint: string; disabled?: boolean; onClick: () => void; data: Record<string, string> }) {
  return (
    <button type="button" {...data} aria-pressed={on} disabled={disabled} onClick={onClick}
      className={`min-h-[52px] text-left px-3 py-2 rounded-xl border bg-[var(--color-surface-elevated)] disabled:opacity-45 ${on ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'}`}>
      <span className="block text-sm font-medium">{title}</span>
      <span className="block text-xs text-muted-foreground">{hint}</span>
    </button>
  );
}

/** Nearest ancestor that scrolls vertically (the page area), or null when the window itself scrolls. */
function scrollArea(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const o = getComputedStyle(p).overflowY;
    if (o === 'auto' || o === 'scroll') return p;
  }
  return null;
}
