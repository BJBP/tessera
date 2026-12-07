/**
 * Background settings shown in the ⚙ modal of a block (block screens). Any block can become a background
 * («Use as background»); a background holds other blocks on top, in nine anchors (core/screenBackground.ts). This is
 * the editing of that: anchor by anchor, stacked or as tabs, each block with its size and how it shows on a phone.
 * Every change goes through `change(...)` (passed from BlockScreen), so editing with ✏ or outside it behaves the same.
 */
import { Suspense, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ANCHORS, addOnTop, coversTooMuch, fraction, moveOnTop, phoneLayout, removeOnTop, setAnchorMode, setOnTop, setOnTopSettings, shiftOnTop,
  type Anchor, type Anchors, type FloatSize, type OnTop, type PhoneMode,
} from '../screenBackground';
import { baseOf, newInstanceId, setSheetStart, usedIds, INSTANCE_SEP, SHEET_STARTS, type Look, type LookEffect, type ScreenEntry } from '../screenLayout';
import type { BlockSettings } from '../blockSettings';
import { DEFAULT_ALPHA, DEFAULT_BLUR, DEFAULT_EFFECT } from '../../core/glass';
import { Modal } from '../../components/shared';
import type { ScreenBlock } from './BlockScreen';
import BlockPicker from './BlockPicker';
import BlockOptions from './BlockOptions';

interface Props {
  /** The block being configured (its `bg` and `anchors` are edited here). */
  entry: ScreenEntry;
  /** Blocks not on the screen nor on top of a background: the ones «+ Añadir encima…» offers. */
  free: ScreenBlock[];
  /** Every block the screen can draw, by id (for the names on top). */
  byId: Map<string, ScreenBlock>;
  /** False when the block sits on top of another background: then it cannot be a background. */
  canBeBackground: boolean;
  /** Applies a change to the whole screen, the same function BlockScreen uses everywhere. */
  change: (fn: (e: ScreenEntry[]) => ScreenEntry[]) => void;
  /** Form to create one of the user's own blocks («+ Nuevo bloque»); when given, the picker offers it. */
  NewBlock?: ComponentType<{ onCreated: (blockId: string) => void; onCancel: () => void }>;
}

/** Local navigation inside the section: none, moving a block, or the two steps of «+ Añadir encima…». */
type Nav =
  | { kind: 'none' }
  | { kind: 'move'; block: string }
  | { kind: 'add-anchor' }
  | { kind: 'add-list'; anchor: Anchor };

const W_OPTS: readonly { v: FloatSize; label: string }[] = [
  { v: 's', label: 'size_s' }, { v: 'm', label: 'size_m' }, { v: 'l', label: 'size_l' },
];
const H_OPTS: readonly { v: 'auto' | FloatSize; label: string }[] = [
  { v: 'auto', label: 'h_auto' }, { v: 's', label: 'size_s' }, { v: 'm', label: 'size_m' }, { v: 'l', label: 'size_l' },
];
const P_OPTS: readonly { v: PhoneMode; label: string }[] = [
  { v: 'auto', label: 'phone_auto' }, { v: 'float', label: 'phone_float' },
  { v: 'sheet', label: 'phone_sheet' }, { v: 'hidden', label: 'phone_hidden' },
];
const LOOK_OPTS: readonly { v: LookEffect; label: string }[] = [
  { v: 'solid', label: 'panel_effect_solid' }, { v: 'glass', label: 'panel_effect_glass' }, { v: 'curved', label: 'panel_effect_curved' },
];
const ITEM_LOOK_OPTS: readonly { v: LookEffect | 'screen'; label: string }[] = [
  { v: 'screen', label: 'look_screen' }, { v: 'solid', label: 'panel_effect_solid' },
  { v: 'glass', label: 'panel_effect_glass' }, { v: 'curved', label: 'panel_effect_curved' },
];

export default function BackgroundSettings({ entry, free, byId, canBeBackground, change, NewBlock }: Props) {
  const { t } = useTranslation();
  const [nav, setNav] = useState<Nav>({ kind: 'none' });
  const [showNew, setShowNew] = useState(false);
  const anchors = entry.anchors ?? {};
  // Finds the block on top with this id (it may be a copy), to read its own label.
  const itemOf = (id: string): OnTop | undefined => {
    for (const a of ANCHORS) {
      const it = anchors[a]?.items.find((x) => x.block === id);
      if (it) return it;
    }
    return undefined;
  };
  const nameOf = (id: string) => {
    const base = byId.get(baseOf(id))?.label ?? id;
    const at = id.indexOf(INSTANCE_SEP);
    return itemOf(id)?.settings?.['label'] ?? (at < 0 ? base : `${base} ${id.slice(at + 1)}`);
  };
  const anchorName = (a: Anchor) => t(`block_ui.screen.anchor_${a}`);

  // Every edit goes through change(...), so it works the same editing with ✏ or outside the edit mode.
  const updateEntry = (fn: (e: ScreenEntry) => ScreenEntry) =>
    change((list) => list.map((e) => (e.block === entry.block ? fn(e) : e)));
  const setAnchors = (next: Anchors) => updateEntry((e) => ({ ...e, anchors: next }));
  // The background's look for the blocks on top (its own `look`), edited here.
  const setLook = (next: Look | undefined) => updateEntry((e) => {
    const copy = { ...e };
    if (next) copy.look = next;
    else delete copy.look;
    return copy;
  });

  const toggleBg = () => updateEntry((e) => {
    if (e.bg) {
      // Turn it off: `bg` is dropped but `anchors` is kept, so it comes back if it is turned on again.
      // Everything else (anchors, title, sheet start, the block's options) is kept.
      const rest = { ...e };
      delete rest.bg;
      return rest;
    }
    const height = !e.height || e.height === 'auto' ? 'm' : e.height;
    const span = e.span === 1 || e.span === 2 ? 'row' : e.span;
    return { ...e, bg: true, height, span };
  });

  const hasAbove = ANCHORS.some((a) => (anchors[a]?.items.length ?? 0) > 0);

  const renderItem = (item: OnTop, index: number, count: number) => {
    const block = byId.get(baseOf(item.block));
    const BlockSettings = block ? block.Settings as unknown as ComponentType<{ value: BlockSettings; onChange: (patch: BlockSettings) => void }> : undefined;
    return (
      <div key={item.block} className="rounded-xl border border-[var(--color-border)] p-2 grid gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm mr-auto min-w-0 truncate">{nameOf(item.block)}</span>
          <Action label={t('block_ui.screen.up', { name: nameOf(item.block) })} disabled={index === 0}
            onClick={() => setAnchors(shiftOnTop(anchors, item.block, -1))}>↑</Action>
          <Action label={t('block_ui.screen.down', { name: nameOf(item.block) })} disabled={index === count - 1}
            onClick={() => setAnchors(shiftOnTop(anchors, item.block, 1))}>↓</Action>
          <Action label={t('block_ui.screen.move', { name: nameOf(item.block) })}
            onClick={() => setNav({ kind: 'move', block: item.block })}>{t('block_ui.screen.move', { name: nameOf(item.block) })}</Action>
          <Action label={t('block_ui.screen.remove', { name: nameOf(item.block) })}
            onClick={() => setAnchors(removeOnTop(anchors, item.block))}>✕</Action>
        </div>
        {coversTooMuch(item) && (
          <p className="text-xs px-2 py-1 rounded-lg bg-yellow-500/15 text-yellow-400 border border-yellow-500/30">
            {t('block_ui.screen.covers_warning')}
          </p>
        )}
        <div className="grid gap-1">
          <p className="text-xs text-muted-foreground">{t('block_ui.screen.width')}</p>
          <div className="flex flex-wrap gap-1">
            {W_OPTS.map((o) => (
              <Mini key={o.v} on={item.w === o.v} label={t(`block_ui.screen.${o.label}`)}
                onClick={() => setAnchors(setOnTop(anchors, item.block, { w: o.v }))} />
            ))}
            <Percent label={t('block_ui.screen.width_percent')} value={Math.round(fraction(item.w, 'w') * 100)}
              onCommit={(v) => setAnchors(setOnTop(anchors, item.block, { w: v }))} />
          </div>
        </div>
        <div className="grid gap-1">
          <p className="text-xs text-muted-foreground">{t('block_ui.screen.height')}</p>
          <div className="flex flex-wrap gap-1">
            {H_OPTS.map((o) => (
              <Mini key={o.v} on={(item.h ?? 'auto') === o.v} label={t(`block_ui.screen.${o.label}`)}
                onClick={() => setAnchors(setOnTop(anchors, item.block, { h: o.v }))} />
            ))}
            <Percent label={t('block_ui.screen.height_percent')}
              value={(item.h ?? 'auto') === 'auto' ? null : Math.round(fraction(item.h, 'h') * 100)}
              onCommit={(v) => setAnchors(setOnTop(anchors, item.block, { h: v }))} />
          </div>
        </div>
        <div className="flex flex-wrap gap-1">
          <Mini on={!item.hideTitle} label={t('block_ui.screen.show_title')}
            onClick={() => setAnchors(setOnTop(anchors, item.block, { hideTitle: !item.hideTitle }))} />
        </div>
        <div className="grid gap-1">
          <p className="text-xs text-muted-foreground">{t('block_ui.screen.phone')}</p>
          <div className="flex flex-wrap gap-1">
            {P_OPTS.map((o) => (
              <Mini key={o.v} on={(item.phone ?? 'auto') === o.v} label={t(`block_ui.screen.${o.label}`)}
                onClick={() => setAnchors(setOnTop(anchors, item.block, { phone: o.v }))} />
            ))}
          </div>
        </div>
        <div className="grid gap-1">
          <p className="text-xs text-muted-foreground">{t('block_ui.screen.look')}</p>
          <div className="flex flex-wrap gap-1">
            {ITEM_LOOK_OPTS.map((o) => (
              <Mini key={o.v} on={(item.look ?? 'screen') === o.v}
                label={o.v === 'screen' ? t('block_ui.screen.look_screen') : t(`block_ui.screen.${o.label}`)}
                onClick={() => setAnchors(setOnTop(anchors, item.block, { look: o.v === 'screen' ? undefined : o.v }))} />
            ))}
          </div>
        </div>
        {block && BlockSettings ? (
          <Suspense fallback={<p className="text-xs text-muted-foreground">{t('block_ui.screen.loading')}</p>}>
            <BlockSettings value={item.settings ?? {}}
              onChange={(patch) => setAnchors(setOnTopSettings(anchors, item.block, patch))} />
          </Suspense>
        ) : null}
        {!block?.Settings && block?.options && block.options.length > 0 && (
          <BlockOptions options={block.options} value={item.settings ?? {}}
            onChange={(patch) => setAnchors(setOnTopSettings(anchors, item.block, patch))} />
        )}
      </div>
    );
  };

  return (
    <div className="grid gap-2">
      {canBeBackground && (
        <>
          <p className="text-sm font-medium mt-2">{t('block_ui.screen.bg')}</p>
          <Choice on={entry.bg === true} title={t('block_ui.screen.bg_use')}
            hint={t(entry.bg ? 'block_ui.screen.bg_use_hint_on' : 'block_ui.screen.bg_use_hint_off')}
            data={{ 'data-bg': entry.bg === true ? 'on' : 'off' }} onClick={toggleBg} />
        </>
      )}

      {entry.bg && (
        <>
          <p className="text-sm font-medium mt-2">{t('block_ui.screen.above')}</p>

          <div className="grid gap-1">
            <p className="text-xs text-muted-foreground">{t('block_ui.screen.look_above')}</p>
            <div className="flex flex-wrap gap-1">
              {LOOK_OPTS.map((o) => (
                <Mini key={o.v} on={(entry.look?.effect ?? DEFAULT_EFFECT) === o.v} label={t(`block_ui.screen.${o.label}`)}
                  onClick={() => setLook(o.v === 'solid' ? { effect: 'solid' } : { effect: o.v, alpha: entry.look?.alpha, blur: entry.look?.blur })} />
              ))}
            </div>
            {(entry.look?.effect ?? DEFAULT_EFFECT) !== 'solid' && (
              <>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-muted-foreground w-24 shrink-0">{t('block_ui.screen.panel_alpha')}</span>
                  <input type="range" min={0} max={70} step={5} value={entry.look?.alpha ?? DEFAULT_ALPHA}
                    aria-label={t('block_ui.screen.panel_alpha')}
                    onChange={(e) => setLook({ effect: entry.look?.effect ?? DEFAULT_EFFECT, alpha: Number(e.target.value), blur: entry.look?.blur })}
                    className="flex-1" />
                  <span className="text-xs w-10 text-right">{entry.look?.alpha ?? DEFAULT_ALPHA} %</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground w-24 shrink-0">{t('block_ui.screen.panel_blur')}</span>
                  <input type="range" min={0} max={30} step={2} value={entry.look?.blur ?? DEFAULT_BLUR}
                    aria-label={t('block_ui.screen.panel_blur')}
                    onChange={(e) => setLook({ effect: entry.look?.effect ?? DEFAULT_EFFECT, alpha: entry.look?.alpha, blur: Number(e.target.value) })}
                    className="flex-1" />
                  <span className="text-xs w-10 text-right">{entry.look?.blur ?? DEFAULT_BLUR} px</span>
                </div>
              </>
            )}
          </div>

          {nav.kind !== 'none' && (
            <div className="rounded-xl border border-[var(--color-border)] p-2 grid gap-2">
              {nav.kind === 'move' && (
                <>
                  <p className="text-sm">{t('block_ui.screen.move_to', { name: nameOf(nav.block) })}</p>
                  <AnchorGrid onPick={(a) => { setAnchors(moveOnTop(anchors, nav.block, a)); setNav({ kind: 'none' }); }} />
                </>
              )}
              {nav.kind === 'add-anchor' && (
                <>
                  <p className="text-sm">{t('block_ui.screen.add_above_title')}</p>
                  <AnchorGrid onPick={(a) => setNav({ kind: 'add-list', anchor: a })} />
                </>
              )}
              {nav.kind === 'add-list' && (
                <>
                  <p className="text-sm">{t('block_ui.screen.add_above_pick', { anchor: anchorName(nav.anchor) })}</p>
                  {free.length === 0
                    ? <p className="text-xs text-muted-foreground">{t('block_ui.screen.none_left')}</p>
                    : <BlockPicker blocks={free}
                        onPick={(b) => {
                          const anchor = nav.anchor;
                          change((list) => {
                            const id = b.multiple ? newInstanceId(b.id, usedIds(list)) : b.id;
                            return list.map((e) => (e.block === entry.block ? { ...e, anchors: addOnTop(e.anchors ?? {}, anchor, id) } : e));
                          });
                          setNav({ kind: 'none' });
                        }}
                        onNew={NewBlock ? () => setShowNew(true) : undefined} />}
                </>
              )}
              <button type="button" className="min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-sm"
                onClick={() => setNav({ kind: 'none' })}>{t('block_ui.screen.cancel')}</button>
            </div>
          )}

          {!hasAbove && <p className="text-xs text-muted-foreground">{t('block_ui.screen.none_above')}</p>}

          {phoneLayout(anchors).sheet.length > 0 && (
            <div className="grid gap-1">
              <p className="text-xs text-muted-foreground">{t('block_ui.screen.sheet_start')}</p>
              <div className="flex flex-wrap gap-1">
                {SHEET_STARTS.map((s) => (
                  <Mini key={s} on={(entry.sheet ?? 'tabs') === s} label={t(`block_ui.screen.sheet_start_${s}`)}
                    onClick={() => change((list) => setSheetStart(list, entry.block, s))} />
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{t('block_ui.screen.sheet_start_hint')}</p>
            </div>
          )}

          {ANCHORS.map((a) => {
            const slot = anchors[a];
            if (!slot || slot.items.length === 0) return null;
            return (
              <div key={a} className="grid gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{anchorName(a)}</span>
                  {slot.items.length > 1 && (
                    <span className="ml-auto inline-flex gap-1">
                      <Mini on={slot.mode !== 'tabs'} label={t('block_ui.screen.stack')}
                        onClick={() => setAnchors(setAnchorMode(anchors, a, 'stack'))} />
                      <Mini on={slot.mode === 'tabs'} label={t('block_ui.screen.tabs')}
                        onClick={() => setAnchors(setAnchorMode(anchors, a, 'tabs'))} />
                    </span>
                  )}
                </div>
                {slot.items.map((item, index) => renderItem(item, index, slot.items.length))}
              </div>
            );
          })}

          <button type="button" className="min-h-[44px] px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-sm"
            onClick={() => setNav({ kind: 'add-anchor' })}>{t('block_ui.screen.add_above')}</button>
        </>
      )}

      {NewBlock && (
        <Modal open={showNew} onClose={() => setShowNew(false)} title={t('block_ui.screen.new_block')} size="md">
          <div className="p-3">
            <NewBlock onCancel={() => setShowNew(false)} onCreated={(blockId) => {
              if (nav.kind === 'add-list') {
                const anchor = nav.anchor;
                change((list) => list.map((e) => (e.block === entry.block ? { ...e, anchors: addOnTop(e.anchors ?? {}, anchor, blockId) } : e)));
              }
              setShowNew(false);
              setNav({ kind: 'none' });
            }} />
          </div>
        </Modal>
      )}
    </div>
  );
}

/** A choice row with a title and a hint, `aria-pressed` reflects the current value. */
function Choice({ on, title, hint, onClick, data = {} }: { on: boolean; title: string; hint?: string; onClick: () => void; data?: Record<string, string> }) {
  return (
    <button type="button" {...data} aria-pressed={on} onClick={onClick}
      className={`min-h-[52px] text-left px-3 py-2 rounded-xl border bg-[var(--color-surface-elevated)] ${on ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'}`}>
      <span className="block text-sm font-medium">{title}</span>
      {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
    </button>
  );
}

/** A small toggle (sizes, phone mode, stacked/tabs). */
function Mini({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={`min-h-[44px] px-3 rounded-lg text-xs border ${on ? 'border-[var(--color-primary)]' : 'border-[var(--color-border)]'}`}>{label}</button>
  );
}

/** An exact size in % of the background (10–100); applied on Enter or when the field loses focus. */
function Percent({ label, value, onCommit }: { label: string; value: number | null; onCommit: (v: number) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value));
  useEffect(() => { setText(value === null ? '' : String(value)); }, [value]);
  const commit = () => {
    const n = Number(text);
    if (Number.isInteger(n) && n >= 10 && n <= 100) { if (n !== value) onCommit(n); }
    else setText(value === null ? '' : String(value));
  };
  return (
    <label className="flex items-center gap-1 text-xs">
      <input type="number" inputMode="numeric" min={10} max={100} step={1} aria-label={label} value={text}
        onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') commit(); }}
        className="min-h-[44px] w-16 px-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-sm" />
      %
    </label>
  );
}

/** An action button (↑ ↓ Move ✕) with an accessible label. */
function Action({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick}
      className="min-h-[44px] min-w-[44px] px-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-elevated)] disabled:opacity-45 text-sm">{children}</button>
  );
}

/** The nine anchors in a 3×3 grid, to choose a destination. */
function AnchorGrid({ onPick }: { onPick: (a: Anchor) => void }) {
  const { t } = useTranslation();
  return (
    <div className="grid grid-cols-3 gap-1">
      {ANCHORS.map((a) => (
        <button key={a} type="button" onClick={() => onPick(a)}
          className="min-h-[44px] px-1 py-1 rounded-lg border border-[var(--color-border)] text-[11px] leading-tight">
          {t(`block_ui.screen.anchor_${a}`)}
        </button>
      ))}
    </div>
  );
}
