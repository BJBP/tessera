/**
 * Floating blocks over a background (block screens). A screen block can be a background that holds other
 * blocks on top, in nine anchors (corners, sides and centre). Each anchor stacks its blocks or shows them as tabs;
 * on a phone each block chooses how it appears. Pure functions only, no React and no DOM, for tests.
 */

import { parseBlockSettings, mergeBlockSettings, type BlockSettings } from './blockSettings.ts';
import { LOOK_EFFECTS, type Look, type LookEffect } from './screenLayout.ts';
import { DEFAULT_EFFECT } from './glass.ts';

export type Anchor = 'tl' | 't' | 'tr' | 'l' | 'c' | 'r' | 'bl' | 'b' | 'br';
export const ANCHORS: readonly Anchor[] = ['tl', 't', 'tr', 'l', 'c', 'r', 'bl', 'b', 'br'];

/** Below this width (in CSS pixels) a background uses the phone shape even when the screen is not a single column:
 *  a portrait tablet (~820px) is wide enough for the desktop shape but its side panels get too narrow and the text
 *  breaks letter by letter. */
export const COMPACT_BACKGROUND_WIDTH = 900;

/** True when a background this wide should use the phone shape: a positive width below COMPACT_BACKGROUND_WIDTH. */
export function isCompactBackground(width: number): boolean {
  return width > 0 && width < COMPACT_BACKGROUND_WIDTH;
}

/** Flex alignment that puts an anchor's cards at its corner/side/centre. A top/bottom anchor (t, c, b) lays its
 *  cards in a row, the rest in a column; with a column the main axis is vertical, so justifyContent follows the
 *  vertical position and alignItems the horizontal one (and the other way round for a row). */
export function anchorFlex(a: Anchor): { justifyContent: string; alignItems: string; flexDirection: 'row' | 'column' } {
  const horizontal = a === 'tl' || a === 'l' || a === 'bl' ? 'flex-start'
    : a === 'tr' || a === 'r' || a === 'br' ? 'flex-end' : 'center';
  const vertical = a === 'tl' || a === 't' || a === 'tr' ? 'flex-start'
    : a === 'bl' || a === 'b' || a === 'br' ? 'flex-end' : 'center';
  if (a === 't' || a === 'c' || a === 'b') {
    return { justifyContent: horizontal, alignItems: vertical, flexDirection: 'row' };
  }
  return { justifyContent: vertical, alignItems: horizontal, flexDirection: 'column' };
}

/** Size of a floating block: small, medium, large, or a percent (10..100) of the background. */
export type FloatSize = 's' | 'm' | 'l' | number;
/** Where a floating block goes on a phone. */
export type PhoneMode = 'auto' | 'float' | 'sheet' | 'hidden';

export interface OnTop {
  block: string;
  w?: FloatSize;
  h?: 'auto' | FloatSize;
  phone?: PhoneMode;
  settings?: BlockSettings;
  /** Its title bar is hidden (the ⚙ list still names it). */
  hideTitle?: boolean;
  /** Its own surface effect; missing = «Like the screen» (the background's look). */
  look?: LookEffect;
}
export interface AnchorSlot { mode: 'stack' | 'tabs'; items: OnTop[] }
export type Anchors = Partial<Record<Anchor, AnchorSlot>>;

const isFloatSize = (v: unknown): v is FloatSize =>
  v === 's' || v === 'm' || v === 'l' || (typeof v === 'number' && Number.isInteger(v) && v >= 10 && v <= 100);
const isHeightSize = (v: unknown): v is 'auto' | FloatSize => v === 'auto' || isFloatSize(v);
const isPhoneMode = (v: unknown): v is PhoneMode =>
  v === 'auto' || v === 'float' || v === 'sheet' || v === 'hidden';
const isLookEffect = (v: unknown): v is LookEffect => LOOK_EFFECTS.includes(v as LookEffect);

function cloneAnchors(anchors: Anchors): Anchors {
  const out: Anchors = {};
  for (const a of ANCHORS) {
    const slot = anchors[a];
    if (!slot) continue;
    out[a] = { mode: slot.mode, items: slot.items.map((it) => ({ ...it })) };
  }
  return out;
}

/** Reads stored anchors: drops unknown anchors, invalid items, a block repeated in several anchors (keeps the first),
 *  invalid sizes (w/h: 's'|'m'|'l' or an integer 10..100; h may also be 'auto'), invalid phone modes; mode defaults to
 *  'stack'; empty anchors are dropped. `known` (optional) drops unknown block ids. Never throws. */
export function parseAnchors(raw: unknown, known?: (id: string) => boolean): Anchors {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const source = raw as Record<string, unknown>;
  const seen = new Set<string>();
  const out: Anchors = {};
  for (const anchor of ANCHORS) {
    const slot = source[anchor];
    if (!slot || typeof slot !== 'object' || Array.isArray(slot)) continue;
    const itemsRaw = (slot as { items?: unknown }).items;
    if (!Array.isArray(itemsRaw)) continue;
    const mode: 'stack' | 'tabs' = (slot as { mode?: unknown }).mode === 'tabs' ? 'tabs' : 'stack';
    const items: OnTop[] = [];
    for (const it of itemsRaw) {
      if (!it || typeof it !== 'object') continue;
      const { block, w, h, phone } = it as { block?: unknown; w?: unknown; h?: unknown; phone?: unknown };
      if (typeof block !== 'string' || !block || seen.has(block) || (known && !known(block))) continue;
      seen.add(block);
      const item: OnTop = { block };
      if (isFloatSize(w)) item.w = w;
      if (isHeightSize(h)) item.h = h;
      if (isPhoneMode(phone)) item.phone = phone;
      if ((it as { hideTitle?: unknown }).hideTitle === true) item.hideTitle = true;
      const look = (it as { look?: unknown }).look;
      if (isLookEffect(look)) item.look = look;
      const settings = parseBlockSettings((it as { settings?: unknown }).settings);
      if (settings) item.settings = settings;
      items.push(item);
    }
    if (items.length === 0) continue;
    out[anchor] = { mode, items };
  }
  return out;
}

/** Block ids on top, in ANCHORS order and item order. */
export function blocksOnTop(anchors: Anchors): string[] {
  const out: string[] = [];
  for (const a of ANCHORS) {
    const slot = anchors[a];
    if (!slot) continue;
    for (const it of slot.items) out.push(it.block);
  }
  return out;
}

/** Adds a block at the end of an anchor (mode 'stack' if the anchor was empty). A block already on top: no change. */
export function addOnTop(anchors: Anchors, anchor: Anchor, block: string, w?: FloatSize): Anchors {
  if (blocksOnTop(anchors).includes(block)) return cloneAnchors(anchors);
  const slot = anchors[anchor];
  const item: OnTop = { block };
  if (w !== undefined && isFloatSize(w)) item.w = w;
  const items = slot ? [...slot.items, item] : [item];
  const mode = slot ? slot.mode : 'stack';
  return { ...anchors, [anchor]: { mode, items } };
}

/** Removes a block from wherever it is on top; an anchor left empty is dropped. */
export function removeOnTop(anchors: Anchors, block: string): Anchors {
  const out: Anchors = {};
  for (const a of ANCHORS) {
    const slot = anchors[a];
    if (!slot) continue;
    const items = slot.items.filter((it) => it.block !== block);
    if (items.length === 0) continue;
    out[a] = { mode: slot.mode, items: items.map((it) => ({ ...it })) };
  }
  return out;
}

/** Moves a block to the end of another anchor, keeping its sizes and phone mode. Same anchor or unknown block: no change. */
export function moveOnTop(anchors: Anchors, block: string, to: Anchor): Anchors {
  const from = ANCHORS.find((a) => anchors[a]?.items.some((it) => it.block === block));
  if (!from || from === to) return cloneAnchors(anchors);
  const item = anchors[from]!.items.find((it) => it.block === block)!;
  const next = removeOnTop(anchors, block);
  const slot = next[to];
  const items = [...(slot ? slot.items : []), { ...item }];
  next[to] = { mode: slot ? slot.mode : 'stack', items };
  return next;
}

/** Moves a block one place earlier (-1) or later (+1) inside its anchor; at the edge: no change. */
export function shiftOnTop(anchors: Anchors, block: string, delta: -1 | 1): Anchors {
  const from = ANCHORS.find((a) => anchors[a]?.items.some((it) => it.block === block));
  if (!from) return cloneAnchors(anchors);
  const slot = anchors[from]!;
  const index = slot.items.findIndex((it) => it.block === block);
  const to = index + delta;
  if (to < 0 || to >= slot.items.length) return cloneAnchors(anchors);
  const items = slot.items.map((it) => ({ ...it }));
  [items[index], items[to]] = [items[to], items[index]];
  return { ...anchors, [from]: { mode: slot.mode, items } };
}

export function setAnchorMode(anchors: Anchors, anchor: Anchor, mode: 'stack' | 'tabs'): Anchors {
  const slot = anchors[anchor];
  if (!slot) return cloneAnchors(anchors);
  return { ...anchors, [anchor]: { mode, items: slot.items.map((it) => ({ ...it })) } };
}

/** Changes w, h and/or phone of a block on top (only the fields given). */
export function setOnTop(anchors: Anchors, block: string, patch: Partial<Pick<OnTop, 'w' | 'h' | 'phone' | 'hideTitle' | 'look'>>): Anchors {
  const from = ANCHORS.find((a) => anchors[a]?.items.some((it) => it.block === block));
  if (!from) return cloneAnchors(anchors);
  const slot = anchors[from]!;
  const items = slot.items.map((it) => {
    if (it.block !== block) return { ...it };
    const next = { ...it };
    if (patch.w !== undefined) next.w = patch.w;
    if (patch.h !== undefined) next.h = patch.h;
    if (patch.phone !== undefined) next.phone = patch.phone;
    if (patch.hideTitle === true) next.hideTitle = true;
    else if (patch.hideTitle === false) delete next.hideTitle;
    if ('look' in patch) {
      if (patch.look !== undefined) next.look = patch.look;
      else delete next.look;
    }
    return next;
  });
  return { ...anchors, [from]: { mode: slot.mode, items } };
}

/** Effective surface settings for a block on top: its own effect if it has one, else the background's; alpha/blur are
 *  always the background's (or glassStyle's defaults). Returns the `{ effect, alpha, blur }` glassStyle understands.
 *  Without a look of its own, the block is glass by default. */
export function lookOf(screen?: Look, item?: LookEffect): { effect: LookEffect; alpha?: number; blur?: number } {
  const effect = item ?? screen?.effect ?? DEFAULT_EFFECT;
  return { effect, ...(screen?.alpha !== undefined ? { alpha: screen.alpha } : {}), ...(screen?.blur !== undefined ? { blur: screen.blur } : {}) };
}

/** Merges per-block settings for a block on top: a value '' deletes that key; when none is left, `settings` is removed. */
export function setOnTopSettings(anchors: Anchors, block: string, patch: BlockSettings): Anchors {
  const from = ANCHORS.find((a) => anchors[a]?.items.some((it) => it.block === block));
  if (!from) return cloneAnchors(anchors);
  const slot = anchors[from]!;
  const items = slot.items.map((it) => {
    if (it.block !== block) return { ...it };
    const settings = mergeBlockSettings(it.settings, patch);
    const next = { ...it };
    if (settings) next.settings = settings;
    else delete next.settings;
    return next;
  });
  return { ...anchors, [from]: { mode: slot.mode, items } };
}

/** Width or height as a fraction of the background: s=0.2, m=0.34, l=0.5, a number n = n/100; h 'auto' or missing = 0.25;
 *  w missing = 0.34. */
export function fraction(size: FloatSize | 'auto' | undefined, axis: 'w' | 'h'): number {
  if (size === undefined || size === 'auto') return axis === 'h' ? 0.25 : 0.34;
  if (size === 's') return 0.2;
  if (size === 'm') return 0.34;
  if (size === 'l') return 0.5;
  return size / 100;
}

/** Share of the background's width covered by the blocks on top along one side (the widest of its three anchors);
 *  0 when that side is empty. Lets a background move its own corner buttons clear of them. */
export function sideCover(anchors: Anchors, side: 'left' | 'right'): number {
  const sideAnchors: Anchor[] = side === 'left' ? ['tl', 'l', 'bl'] : ['tr', 'r', 'br'];
  let max = 0;
  for (const a of sideAnchors) for (const it of anchors[a]?.items ?? []) max = Math.max(max, fraction(it.w, 'w'));
  return max;
}

/** True when one block covers more than half of the background (fraction(w)*fraction(h) > 0.5): the screen warns. */
export function coversTooMuch(item: OnTop): boolean {
  return fraction(item.w, 'w') * fraction(item.h, 'h') > 0.5;
}

/** A block counts as small when fraction(w,'w') <= 0.2 and fraction(h,'h') <= 0.25. */
export function isSmall(item: OnTop): boolean {
  return fraction(item.w, 'w') <= 0.2 && fraction(item.h, 'h') <= 0.25;
}

/** Target list for a block shown as a float on a phone, by its anchor: tl/t/tr → strip, c → centre, the others →
 *  floating. Shared by phone 'float' and by a small phone 'auto' block so both follow the anchor exactly. */
function floatList(anchor: Anchor, lists: { strip: OnTop[]; centre: OnTop[]; floating: OnTop[] }): OnTop[] {
  if (anchor === 'tl' || anchor === 't' || anchor === 'tr') return lists.strip;
  if (anchor === 'c') return lists.centre;
  return lists.floating;
}

/** How the blocks on top are shown on a phone:
 *  - phone 'hidden' → not shown at all;
 *  - phone 'sheet' → sheet;
 *  - phone 'float' → by anchor: tl/t/tr → strip, c → centre, the others → floating;
 *  - phone 'auto' (or missing): if isSmall → exactly like 'float' (by anchor); otherwise → sheet.
 *  Each list keeps ANCHORS order and item order. */
export function phoneLayout(anchors: Anchors): { strip: OnTop[]; centre: OnTop[]; floating: OnTop[]; sheet: OnTop[] } {
  const strip: OnTop[] = [];
  const centre: OnTop[] = [];
  const floating: OnTop[] = [];
  const sheet: OnTop[] = [];
  const floats = { strip, centre, floating };
  for (const a of ANCHORS) {
    const slot = anchors[a];
    if (!slot) continue;
    for (const it of slot.items) {
      const phone = it.phone ?? 'auto';
      if (phone === 'hidden') continue;
      if (phone === 'sheet') { sheet.push({ ...it }); continue; }
      if (phone === 'float') { floatList(a, floats).push({ ...it }); continue; }
      // auto (or missing): small floats by anchor, the rest goes to the sheet.
      if (isSmall(it)) floatList(a, floats).push({ ...it });
      else sheet.push({ ...it });
    }
  }
  return { strip, centre, floating, sheet };
}
