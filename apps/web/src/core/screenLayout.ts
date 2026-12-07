import type { Anchors } from './screenBackground.ts';
import { parseAnchors, blocksOnTop } from './screenBackground.ts';
import { parseBlockSettings, mergeBlockSettings, type BlockSettings } from './blockSettings.ts';

export { parseBlockSettings };
export type { BlockSettings };

/**
 * Block screens (mobile first): a screen is an ordered list of blocks. On a phone it is one column; wider, the same
 * blocks share automatic columns. Each block chooses its width: 1 or 2 columns, «the rest of the row» or the whole
 * row. Pure functions, for tests; core/ui/BlockScreen.tsx draws it.
 */

/** Width of a block: 1 or 2 columns, what the row has left, or the whole row. */
export type Span = 1 | 2 | 'rest' | 'row';
export const SPANS: readonly Span[] = [1, 2, 'rest', 'row'];

/** Height of a block: what its content needs, small, medium, large or the whole screen. */
export type Height = 'auto' | 's' | 'm' | 'l' | 'full';
export const HEIGHTS: readonly Height[] = ['auto', 's', 'm', 'l', 'full'];
/** Fixed heights in px (the whole screen is measured by the screen itself). */
export const HEIGHT_PX: Record<'s' | 'm' | 'l', number> = { s: 200, m: 360, l: 560 };

/** Separator between a block base id and its copy number: 'hello.text~2' is the second copy of 'hello.text'. */
export const INSTANCE_SEP = '~';

/** Base id of a block: everything before the first INSTANCE_SEP ('hello.text~2' → 'hello.text'; 'html:abc' → 'html:abc'). */
export function baseOf(id: string): string {
  const at = id.indexOf(INSTANCE_SEP);
  return at < 0 ? id : id.slice(0, at);
}

/** How the phone's bottom sheet of a background starts: closed (only its tabs, the default), at 40 % or at 88 %. */
export type SheetStart = 'tabs' | 'half' | 'full';
export const SHEET_STARTS: readonly SheetStart[] = ['tabs', 'half', 'full'];

/** Surface effect of the blocks on top of a background (see lib/panelGlass.ts): solid, glass or curved glass. */
export type LookEffect = 'solid' | 'glass' | 'curved';
export const LOOK_EFFECTS: readonly LookEffect[] = ['solid', 'glass', 'curved'];
/** Look of every block on top of a background: its effect plus transparency (0–70) and blur (0–30). Missing = glass. */
export interface Look {
  effect: LookEffect;
  alpha?: number;
  blur?: number;
}

const isLookEffect = (v: unknown): v is LookEffect => LOOK_EFFECTS.includes(v as LookEffect);
/** Reads a stored look; an unknown effect drops it; alpha/blur outside 0–70 / 0–30 are clamped, like glassStyle. */
export function parseLook(raw: unknown): Look | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const { effect, alpha, blur } = raw as { effect?: unknown; alpha?: unknown; blur?: unknown };
  if (!isLookEffect(effect)) return undefined;
  const clamp = (v: unknown, max: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(0, v))) : undefined;
  const a = clamp(alpha, 70);
  const b = clamp(blur, 30);
  return { effect, ...(a !== undefined ? { alpha: a } : {}), ...(b !== undefined ? { blur: b } : {}) };
}

export interface ScreenEntry {
  block: string;
  span: Span;
  height?: Height;
  bg?: boolean;
  anchors?: Anchors;
  settings?: BlockSettings;
  /** The block's title bar is hidden (outside editing); on the screen entry, the screen's own title. */
  hideTitle?: boolean;
  /** A background's phone sheet start; missing = 'tabs'. */
  sheet?: 'half' | 'full';
  /** On a background, the look of every block on top; missing = glass. */
  look?: Look;
}

/** Reserved entry that holds options of the screen itself (its title); never drawn as a block, kept first. */
export const SCREEN_ENTRY = '@screen';
export const isScreenEntry = (e: ScreenEntry) => e.block === SCREEN_ENTRY;

/** Smallest width of a column, and the gap between blocks, in px. */
export const MIN_COLUMN = 320;
export const GAP = 12;

/** How many columns fit in this width (at least 1). */
export function columnsFor(width: number, min = MIN_COLUMN, gap = GAP): number {
  if (!Number.isFinite(width) || width <= 0) return 1;
  return Math.max(1, Math.floor((width + gap) / (min + gap)));
}

const isSpan = (v: unknown): v is Span => v === 1 || v === 2 || v === 'rest' || v === 'row';
const isHeight = (v: unknown): v is Height => v === 'auto' || v === 's' || v === 'm' || v === 'l' || v === 'full';
const rank = (h: Height) => HEIGHTS.indexOf(h);

/** Whether a height is allowed for a block with this minimum ('auto' always is, except where `fixed` asks for one). */
export function heightAllowed(h: Height, min: Height = 'auto', fixed = false): boolean {
  if (h === 'auto') return !fixed && min === 'auto';
  return min === 'auto' || rank(h) >= rank(min);
}

/** The height a block really gets: the chosen one, raised to its minimum; `fixed` (a background) is never automatic. */
export function effectiveHeight(h: Height | undefined, min: Height = 'auto', fixed = false): Height {
  let out: Height = h ?? 'auto';
  if (out === 'auto' && (fixed || min !== 'auto')) out = min === 'auto' ? 'm' : min;
  if (out !== 'auto' && min !== 'auto' && rank(out) < rank(min)) out = min;
  return out;
}

/** Columns each block takes, row by row. «rest» fills what the row has left after the fixed blocks next to it. */
export function spansFor(entries: readonly ScreenEntry[], cols: number): number[] {
  const fixed = (e: ScreenEntry) => (e.span === 'row' ? cols : Math.min(cols, e.span === 2 ? 2 : 1));
  const out: number[] = [];
  let used = 0;
  entries.forEach((e, i) => {
    let s: number;
    if (e.span === 'rest') {
      if (used >= cols) used = 0;
      // Fixed blocks right after it that still fit in this row keep their place.
      let after = 0;
      for (let k = i + 1; k < entries.length && entries[k].span !== 'rest' && entries[k].span !== 'row'; k++) {
        const f = fixed(entries[k]);
        if (used + 1 + after + f > cols) break;
        after += f;
      }
      s = Math.max(1, cols - used - after);
    } else {
      s = fixed(e);
      if (used + s > cols) used = 0;
    }
    out.push(s);
    used += s;
    if (used >= cols) used = 0;
  });
  return out;
}

/** Reads a stored screen; anything invalid is dropped, unknown blocks too (when `known` is given), no repeats. */
export function parseScreen(raw: string | null, known?: (id: string) => boolean): ScreenEntry[] | null {
  if (!raw) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(v)) return null;
  const seen = new Set<string>();
  const out: ScreenEntry[] = [];
  for (const item of v) {
    if (!item || typeof item !== 'object') continue;
    const { block, span } = item as { block?: unknown; span?: unknown };
    if (typeof block !== 'string' || !block || seen.has(block)) continue;
    const hideTitle = (item as { hideTitle?: unknown }).hideTitle === true;
    if (block === SCREEN_ENTRY) {
      seen.add(block);
      if (hideTitle) out.unshift({ block, span: 1, hideTitle: true });
      continue;
    }
    if (known && !known(block)) continue;
    seen.add(block);
    const sheet = (item as { sheet?: unknown }).sheet;
    const height = (item as { height?: unknown }).height;
    const bg = (item as { bg?: unknown }).bg;
    const anchors = parseAnchors((item as { anchors?: unknown }).anchors);
    const settings = parseBlockSettings((item as { settings?: unknown }).settings);
    const look = parseLook((item as { look?: unknown }).look);
    out.push({
      block,
      span: isSpan(span) ? span : 1,
      ...(isHeight(height) && height !== 'auto' ? { height } : {}),
      ...(bg === true ? { bg: true } : {}),
      ...(Object.keys(anchors).length > 0 ? { anchors } : {}),
      ...(settings ? { settings } : {}),
      ...(hideTitle ? { hideTitle: true } : {}),
      ...(sheet === 'half' || sheet === 'full' ? { sheet } : {}),
      ...(look ? { look } : {}),
    });
  }
  return out;
}

/** Moves the block at `index` one place up (-1) or down (+1). */
export function moveEntry(entries: readonly ScreenEntry[], index: number, delta: -1 | 1): ScreenEntry[] {
  const to = index + delta;
  if (index < 0 || index >= entries.length || to < 0 || to >= entries.length) return [...entries];
  const next = [...entries];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Moves a block to sit just before another one (drag and drop on wide screens); unknown ids change nothing. */
export function moveBefore(entries: readonly ScreenEntry[], block: string, before: string): ScreenEntry[] {
  const from = entries.findIndex((e) => e.block === block);
  if (from < 0 || block === before || !entries.some((e) => e.block === before)) return [...entries];
  const rest = entries.filter((e) => e.block !== block);
  const to = rest.findIndex((e) => e.block === before);
  return [...rest.slice(0, to), entries[from], ...rest.slice(to)];
}

export function setHeight(entries: readonly ScreenEntry[], block: string, height: Height): ScreenEntry[] {
  return entries.map((e) => (e.block === block ? { ...e, height } : e));
}

/** Shows or hides a block's title bar (outside editing). */
export function setTitleHidden(entries: readonly ScreenEntry[], block: string, hidden: boolean): ScreenEntry[] {
  return entries.map((e) => {
    if (e.block !== block) return e;
    const next = { ...e };
    if (hidden) next.hideTitle = true;
    else delete next.hideTitle;
    return next;
  });
}

/** Whether the screen's own title is hidden. */
export function screenTitleHidden(entries: readonly ScreenEntry[]): boolean {
  return entries.some((e) => isScreenEntry(e) && e.hideTitle === true);
}

/** Shows or hides the screen's own title: hiding adds the screen entry first, showing removes it. */
export function setScreenTitleHidden(entries: readonly ScreenEntry[], hidden: boolean): ScreenEntry[] {
  const rest = entries.filter((e) => !isScreenEntry(e));
  return hidden ? [{ block: SCREEN_ENTRY, span: 1, hideTitle: true }, ...rest] : rest;
}

/** How a background's phone sheet starts ('tabs' removes the option: it is the default). */
export function setSheetStart(entries: readonly ScreenEntry[], block: string, start: SheetStart): ScreenEntry[] {
  return entries.map((e) => {
    if (e.block !== block) return e;
    const next = { ...e };
    if (start === 'tabs') delete next.sheet;
    else next.sheet = start;
    return next;
  });
}

/** Adds a block at the end (once). */
export function addEntry(entries: readonly ScreenEntry[], block: string, span: Span = 1): ScreenEntry[] {
  return entries.some((e) => e.block === block) ? [...entries] : [...entries, { block, span }];
}

export function removeEntry(entries: readonly ScreenEntry[], block: string): ScreenEntry[] {
  return entries.filter((e) => e.block !== block);
}

export function setSpan(entries: readonly ScreenEntry[], block: string, span: Span): ScreenEntry[] {
  return entries.map((e) => (e.block === block ? { ...e, span } : e));
}

/** Merges per-block settings for one block: a value '' deletes that key; when none is left, `settings` is removed. */
export function setEntrySettings(entries: readonly ScreenEntry[], block: string, patch: BlockSettings): ScreenEntry[] {
  return entries.map((e) => {
    if (e.block !== block) return e;
    const settings = mergeBlockSettings(e.settings, patch);
    const next = { ...e };
    if (settings) next.settings = settings;
    else delete next.settings;
    return next;
  });
}

/** Id for a new copy of `base`: `base` when free, otherwise `base~2`, `base~3`… the first not in `taken`. */
export function newInstanceId(base: string, taken: readonly string[]): string {
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}${INSTANCE_SEP}${n}`)) n += 1;
  return `${base}${INSTANCE_SEP}${n}`;
}

/** Every block id a screen uses: each entry's block plus the blocks that sit on top of its background. */
export function usedIds(entries: readonly ScreenEntry[]): string[] {
  const out: string[] = [];
  for (const e of entries) {
    if (isScreenEntry(e)) continue;
    out.push(e.block);
    if (e.anchors) out.push(...blocksOnTop(e.anchors));
  }
  return out;
}
