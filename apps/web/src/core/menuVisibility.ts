/**
 * Which module pages appear in the menu, per person (this browser). A page shows unless it declares
 * `hiddenInMenu`; the person's choice in Settings › Modules (👁) overrides that default. A hidden page still
 * works: it opens from «Open» in Modules or from its address.
 */
import type { PageSpec } from './types.ts';

const KEY = 'tessera:menu_pages';

/** Path → shown in the menu. Only the person's explicit choices are stored. */
export type MenuChoices = Record<string, boolean>;

/** Reads the stored JSON; anything invalid is ignored. Pure, for tests. */
export function parseMenuChoices(raw: string | null): MenuChoices {
  let v: unknown;
  try { v = raw ? JSON.parse(raw) : {}; } catch { return {}; }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, shown]) => typeof shown === 'boolean')) as MenuChoices;
}

/** The person's choice wins; without one, the page's own default. Pure, for tests. */
export function isPageInMenu(page: Pick<PageSpec, 'path' | 'hiddenInMenu'>, choices: MenuChoices): boolean {
  return menuState(page, {}, choices).shown;
}

/** Where the decision for a page comes from: its own default, the organization's choice or this person's. */
export type MenuLevel = 'default' | 'org' | 'you';

/**
 * Whether a page shows in the menu and why. The person's choice wins; without one, the organization's; without
 * one, the page's own default (`hiddenInMenu`). Pure, for tests.
 */
export function menuState(
  page: Pick<PageSpec, 'path' | 'hiddenInMenu'>,
  org: MenuChoices,
  personal: MenuChoices,
): { shown: boolean; by: MenuLevel } {
  const mine = personal[page.path];
  if (mine !== undefined) return { shown: mine, by: 'you' };
  const theirs = org[page.path];
  if (theirs !== undefined) return { shown: theirs, by: 'org' };
  return { shown: !page.hiddenInMenu, by: 'default' };
}

/** Raw stored text: a stable snapshot for useSyncExternalStore. */
export function getMenuChoicesRaw(): string | null {
  try { return localStorage.getItem(KEY); } catch { return null; }
}

export function subscribeMenuChoices(listener: () => void): () => void {
  window.addEventListener(KEY, listener);
  window.addEventListener('storage', listener);
  return () => { window.removeEventListener(KEY, listener); window.removeEventListener('storage', listener); };
}

/** A copy of the choices with one path set; `null` removes the path (back to the level below). Pure, for tests. */
export function setMenuChoice(choices: MenuChoices, path: string, value: boolean | null): MenuChoices {
  const next = { ...choices };
  if (value === null) delete next[path];
  else next[path] = value;
  return next;
}

export function setPageInMenu(path: string, shown: boolean): void {
  const next = setMenuChoice(parseMenuChoices(getMenuChoicesRaw()), path, shown);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: not kept */ }
  window.dispatchEvent(new Event(KEY));
}

/** Removes the person's own choice for a path, so it follows the organization again («As the organization»). */
export function clearPageInMenu(path: string): void {
  const next = setMenuChoice(parseMenuChoices(getMenuChoicesRaw()), path, null);
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage unavailable: not kept */ }
  window.dispatchEvent(new Event(KEY));
}
