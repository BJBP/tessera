/**
 * Draws a background block (a screen block with `bg: true`) and the blocks that sit on top of it, in nine anchors
 * (core/screenBackground.ts). On wide screens each anchor is placed at its corner/side/centre; on a phone the blocks
 * are regrouped by `phoneLayout` (top strip, centre, floating column and a bottom sheet).
 *
 * A block on top is a card with its name and its content below. In tabs mode the blocks that are not selected stay
 * mounted and are hidden with `display: none`: moving an <iframe> in the DOM reloads it, and an HTML module frame
 * takes a second load as a failure. Within an anchor the DOM order is stable (by block id) and CSS `order` sets the
 * visible order, for the same reason.
 */
import { Suspense, useEffect, useRef, useState, type CSSProperties, type ComponentType as ReactComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ANCHORS, anchorFlex, fraction, isCompactBackground, lookOf, phoneLayout, sideCover, type Anchor, type AnchorSlot, type OnTop } from '../screenBackground';
import { baseOf, INSTANCE_SEP, type ScreenEntry, type SheetStart } from '../screenLayout';
import { panelEffect, glassStyle } from '../../core/glass';
import type { ScreenBlock } from './BlockScreen';
import type { BlockSettings } from '../blockSettings';
import { BackgroundPortProvider } from './backgroundPort';
import GlassCard from './GlassCard';

interface Props {
  /** The background entry: its block is the background, its anchors hold the blocks on top. */
  entry: ScreenEntry;
  /** Every block the screen can draw, by id. A block on top that is missing here is not drawn. */
  byId: Map<string, ScreenBlock>;
  /** A phone (one column): the blocks on top follow `phoneLayout` instead of the nine anchors. */
  phone: boolean;
}

/** Where each anchor sits on a wide screen is given by anchorFlex (core/screenBackground.ts). */

const CARD: CSSProperties = {
  background: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 12,
  overflow: 'auto',
  display: 'flex',
  flexDirection: 'column',
  minHeight: 0,
  pointerEvents: 'auto',
};

const byIdOrder = (a: OnTop, b: OnTop) => (a.block < b.block ? -1 : a.block > b.block ? 1 : 0);
const sizeOf = (item: OnTop, axis: 'w' | 'h'): string => `${fraction(item[axis], axis) * 100}%`;

/** Phone sheet sizes: 'tabs' leaves only the handle and the tab bar (the default start); 'half' and 'full' show the
 *  selected tab. The start is the background's choice (`entry.sheet`). */
const SHEET_HEIGHT: Record<SheetStart, number | string> = { tabs: 76, half: '40%', full: '88%' };
const nextSheet: Record<SheetStart, SheetStart> = { tabs: 'half', half: 'full', full: 'tabs' };

export default function BackgroundLayer({ entry, byId, phone }: Props) {
  const { t } = useTranslation();
  // Tab selection per anchor (wide screens) and the selected tab of the phone sheet.
  const [tabByAnchor, setTabByAnchor] = useState<Record<string, string>>({});
  const sheetStart: SheetStart = entry.sheet ?? 'tabs';
  const [sheetPos, setSheetPos] = useState<SheetStart>(sheetStart);
  // A new choice in ⚙ shows at once.
  useEffect(() => { setSheetPos(sheetStart); }, [sheetStart]);
  const [sheetTab, setSheetTab] = useState<string>('');

  // The phone shape is used on a phone (one column) and on a narrow background (a portrait tablet), where the desktop
  // side panels would be too thin. The container width comes from a ResizeObserver; before the first measurement the
  // phone prop decides.
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width ?? 0;
      setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const usePhone = phone || isCompactBackground(width);
  // The phone sheet surface: glass when the background's look is not solid (through CSS vars, the skin's panel
  // backgrounds are !important).
  const sheetLook = lookOf(entry.look, undefined);
  const sheetGlass = panelEffect(sheetLook) === 'solid' ? {} : glassStyle(sheetLook);
  const sheetStyle: CSSProperties = sheetGlass.background
    ? { '--glass-bg': sheetGlass.background, '--glass-filter': sheetGlass.backdropFilter } as CSSProperties
    : {};
  // Wide screens: how much the side blocks cover, so the background moves its corner buttons and panels clear of
  // them (a map reads --map-cover-left/right; the 10 px padding and 8 px gap of the anchors are included).
  const coverPx = (side: 'left' | 'right') => {
    const f = usePhone ? 0 : sideCover(entry.anchors ?? {}, side);
    return f > 0 ? Math.round(f * width) + 18 : 0;
  };
  const coverVars = { '--map-cover-left': `${coverPx('left')}px`, '--map-cover-right': `${coverPx('right')}px` } as CSSProperties;

  const bg = byId.get(baseOf(entry.block));
  const BgComponent = bg ? bg.Component as unknown as ReactComponentType<{ settings?: BlockSettings }> : undefined;
  const anchors = entry.anchors ?? {};

  // A block on top may be a copy ('hello.text~2'); its name is its own label, else the block name plus " n".
  const nameFor = (item: OnTop) => {
    const base = byId.get(baseOf(item.block))?.label ?? item.block;
    const at = item.block.indexOf(INSTANCE_SEP);
    return item.settings?.['label'] ?? (at < 0 ? base : `${base} ${item.block.slice(at + 1)}`);
  };

  const barOf = (item: OnTop) => item.hideTitle ? null : (
    <div className="flex items-center px-2 py-1 border-b border-[var(--color-border)]" style={{ flex: 'none' }}>
      <span className="text-xs font-semibold truncate">{nameFor(item)}</span>
    </div>
  );
  const bodyOf = (item: OnTop) => {
    const block = byId.get(baseOf(item.block));
    if (!block) return null;
    const BlockComponent = block.Component as unknown as ReactComponentType<{ settings?: BlockSettings }>;
    return (
      <div className="flex-1 min-h-0 overflow-auto p-2">
        <Suspense fallback={<p className="text-xs text-muted-foreground">{t('block_ui.screen.loading')}</p>}>
          <BlockComponent settings={item.settings} />
        </Suspense>
      </div>
    );
  };

  /** One anchor on a wide screen: a full-size overlay so the card width is a fraction of the whole background. */
  const desktopAnchor = (anchor: Anchor, slot: AnchorSlot) => {
    const items = slot.items.filter((it) => byId.has(baseOf(it.block)));
    if (items.length === 0) return null;
    const a = anchorFlex(anchor);
    const overlay: CSSProperties = {
      position: 'absolute', inset: 0, display: 'flex', gap: 8, padding: 10,
      justifyContent: a.justifyContent, alignItems: a.alignItems, flexDirection: a.flexDirection,
      // A row anchor (t, c, b) wraps its cards to the next line when they do not fit, instead of overflowing.
      flexWrap: a.flexDirection === 'row' ? 'wrap' : 'nowrap',
      pointerEvents: 'none',
    };

    if (slot.mode === 'tabs' && items.length > 1) {
      const current = tabByAnchor[anchor];
      const sel = current && items.some((it) => it.block === current) ? current : items[0].block;
      const selItem = items.find((it) => it.block === sel)!;
      // DOM order stays by block id; only the selected body is shown, the others keep their place hidden.
      const ordered = [...items].sort(byIdOrder);
      return (
        <div key={anchor} style={overlay}>
          <GlassCard settings={lookOf(entry.look, selItem.look)} style={{ ...CARD, width: sizeOf(selItem, 'w'), height: selItem.h && selItem.h !== 'auto' ? sizeOf(selItem, 'h') : undefined }}>
            <div role="tablist" className="flex gap-1 px-1 py-1 overflow-x-auto border-b border-[var(--color-border)]" style={{ flex: 'none', pointerEvents: 'auto' }}>
              {items.map((it) => (
                <button key={it.block} type="button" role="tab" aria-selected={it.block === sel}
                  className="min-h-[36px] px-3 rounded-lg text-xs whitespace-nowrap"
                  onClick={() => setTabByAnchor((s) => ({ ...s, [anchor]: it.block }))}>
                  {nameFor(it)}
                </button>
              ))}
            </div>
            {ordered.map((it) => (
              <div key={it.block} style={{ display: it.block === sel ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                {bodyOf(it)}
              </div>
            ))}
          </GlassCard>
        </div>
      );
    }

    const order = new Map(items.map((it, i) => [it.block, i] as const));
    const ordered = [...items].sort(byIdOrder);
    return (
      <div key={anchor} style={overlay}>
        {ordered.map((it) => {
          return (
            <GlassCard key={it.block} settings={lookOf(entry.look, it.look)} style={{ ...CARD, order: order.get(it.block), width: sizeOf(it, 'w'), height: it.h && it.h !== 'auto' ? sizeOf(it, 'h') : undefined }}>
              {barOf(it)}
              {bodyOf(it)}
            </GlassCard>
          );
        })}
      </div>
    );
  };

  const phoneCard = (item: OnTop, maxWidth: string) => {
    if (!byId.has(baseOf(item.block))) return null;
    // On a phone the card follows its height too: a fraction of the background, or at most 40% when automatic, so an
    // HTML module does not grow too tall (the body scrolls inside). Centre is capped at 80% wide, floating at 60%.
    const height = item.h && item.h !== 'auto' ? sizeOf(item, 'h') : '40%';
    return (
      <GlassCard key={item.block} settings={lookOf(entry.look, item.look)} style={{ ...CARD, minWidth: 120, maxWidth, height }}>
        {barOf(item)}
        {bodyOf(item)}
      </GlassCard>
    );
  };

  /** On a phone the blocks on top are regrouped: top strip, centre, floating column and a bottom sheet. */
  const phoneLayer = () => {
    const layout = phoneLayout(anchors);
    const strip = layout.strip.filter((it) => byId.has(baseOf(it.block)));
    const centre = layout.centre.filter((it) => byId.has(baseOf(it.block)));
    const floating = layout.floating.filter((it) => byId.has(baseOf(it.block)));
    const sheet = layout.sheet.filter((it) => byId.has(baseOf(it.block)));
    const sel = sheet.some((it) => it.block === sheetTab) ? sheetTab : sheet[0]?.block ?? '';
    const selectSheet = (id: string) => { setSheetTab(id); if (sheetPos === 'tabs') setSheetPos('half'); };

    return (
      <>
        {strip.length > 0 && (
          <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', gap: 8, overflowX: 'auto', zIndex: 3 }}>
            {strip.map((it) => phoneCard(it, '80%'))}
          </div>
        )}
        {centre.length > 0 && (
          <div style={{ position: 'absolute', top: '42%', left: '50%', transform: 'translate(-50%, -50%)', display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center', zIndex: 3, maxWidth: '80%' }}>
            {centre.map((it) => phoneCard(it, '80%'))}
          </div>
        )}
        {floating.length > 0 && (
          <div style={{ position: 'absolute', top: 66, right: 10, display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', zIndex: 3 }}>
            {floating.map((it) => phoneCard(it, '60%'))}
          </div>
        )}
        {sheet.length > 0 && (
          <div data-ui-glass={sheetGlass.background ? '' : undefined} style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 4,
            background: 'var(--color-surface)', borderTop: '1px solid var(--color-border)',
            borderRadius: '18px 18px 0 0', display: 'flex', flexDirection: 'column',
            height: SHEET_HEIGHT[sheetPos], transition: 'height .2s', ...sheetStyle,
          }}>
            <button type="button" aria-label={t('block_ui.screen.sheet_handle')} onClick={() => setSheetPos((p) => nextSheet[p])}
              style={{ minHeight: 28, flex: 'none', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <span style={{ width: 44, height: 5, borderRadius: 3, background: 'var(--color-border)' }} />
            </button>
            <div className="flex-1 min-h-0 overflow-auto p-2" style={{ display: sheetPos === 'tabs' ? 'none' : undefined }}>
              {sheet.map((it) => (
                <div key={it.block} style={{ display: it.block === sel ? 'block' : 'none' }}>
                  {bodyOf(it)}
                </div>
              ))}
            </div>
            <div role="tablist" className="flex gap-1 px-2 overflow-x-auto border-t border-[var(--color-border)]" style={{ flex: 'none' }}>
              {sheet.map((it) => (
                <button key={it.block} type="button" role="tab" aria-selected={it.block === sel}
                  className={`flex-1 min-h-[44px] px-3 text-xs whitespace-nowrap border-t-2 ${it.block === sel ? 'border-[var(--color-primary)] text-[var(--color-primary)] font-semibold' : 'border-transparent text-muted-foreground'}`}
                  onClick={() => selectSheet(it.block)}>
                  {nameFor(it)}
                </button>
              ))}
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <BackgroundPortProvider>
      <div ref={containerRef} className="relative w-full h-full overflow-hidden map-covered" style={coverVars}>
        {BgComponent ? (
          // zIndex 0 keeps everything the background draws (its own buttons, panels) under the blocks on top.
          <div className="absolute inset-0" style={{ zIndex: 0 }}>
            <Suspense fallback={<p className="text-sm text-muted-foreground p-3">{t('block_ui.screen.loading')}</p>}>
              <BgComponent settings={entry.settings} />
            </Suspense>
          </div>
        ) : null}
        {usePhone ? phoneLayer() : ANCHORS.map((anchor) => {
          const slot = anchors[anchor];
          return slot ? desktopAnchor(anchor, slot) : null;
        })}
      </div>
    </BackgroundPortProvider>
  );
}
