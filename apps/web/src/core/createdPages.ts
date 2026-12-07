/**
 * Pure logic for the organization's `pages` state (core/createdPages.ts): screens created by an admin and the
 * list of series screens they removed. The same rules the server checks (ui_state.py), but here invalid data is
 * dropped instead of failing. Imports carry the `.ts` extension so node --test can load them.
 */
import type { ComponentType, IconName } from './types.ts';
import { isUsable, type ModuleStatus } from './moduleRegistry.ts';
import type { ModuleManifest, PageSpec } from './types.ts';
import type { ScreenEntry } from './screenLayout';

const ID = /^[a-z0-9-]{1,40}$/;
const ICON = /^[a-z0-9-]{1,40}$/;
const MAX = 40;
const TITLE_MAX = 60;

/** A block screen created by an admin: a stable id, a title and an icon. */
export interface CreatedPage {
  id: string;
  title: string;
  icon: IconName;
}

/** The organization's `pages` value: created screens and removed series screens. */
export interface PagesState {
  created: CreatedPage[];
  removed: string[];
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const validId = (v: unknown): v is string => typeof v === 'string' && ID.test(v);
const validIcon = (v: unknown): v is string => typeof v === 'string' && ICON.test(v);
const validTitle = (v: unknown): v is string => typeof v === 'string' && 0 < v.trim().length && v.trim().length <= TITLE_MAX;

/** Parses the stored JSON; anything invalid is dropped (bad entries, repeated ids or icons, long lists). Pure. */
export function parsePages(raw: string | null): PagesState {
  let parsed: unknown;
  try { parsed = raw ? JSON.parse(raw) : {}; } catch { return { created: [], removed: [] }; }
  if (!isRecord(parsed)) return { created: [], removed: [] };
  const created: CreatedPage[] = [];
  const ids = new Set<string>();
  const icons = new Set<string>();
  if (Array.isArray(parsed['created'])) {
    for (const entry of parsed['created'].slice(0, MAX)) {
      if (!isRecord(entry)) continue;
      const { id, title, icon } = entry;
      if (!validId(id) || !validTitle(title) || !validIcon(icon)) continue;
      if (ids.has(id) || icons.has(icon)) continue;
      ids.add(id);
      icons.add(icon);
      created.push({ id, title: title.trim(), icon: icon as IconName });
    }
  }
  const removed: string[] = [];
  if (Array.isArray(parsed['removed'])) {
    for (const entry of parsed['removed'].slice(0, MAX)) if (validId(entry)) removed.push(entry);
  }
  return { created, removed };
}

const stripAccents = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** A new screen id from its title: lowercase, no accents, symbols to '-', no repeated or edge '-', at most 40. */
export function newPageId(title: string, taken: readonly string[]): string {
  let base = stripAccents(title).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
    .replace(/-$/g, '');
  if (!base) base = 'screen';
  if (!taken.includes(base)) return base;
  for (let n = 2; ; n++) {
    const suffix = `-${n}`;
    const candidate = `${base.slice(0, 40 - suffix.length)}${suffix}`;
    if (!taken.includes(candidate)) return candidate;
  }
}

/** The icon names not yet used, in the order given. */
export function freeIcons(all: readonly string[], used: readonly string[]): IconName[] {
  return all.filter((name) => !used.includes(name)) as IconName[];
}

/** How a new screen starts: empty, a full-screen background, or a copy of another screen's arrangement. */
export type StartKind = 'empty' | 'background' | 'copy';

/** The initial arrangement of a new screen. `copyOf` is used by 'copy' (empty when there is nothing to copy). Pure. */
export function startLayout(kind: StartKind, copyOf?: ScreenEntry[]): ScreenEntry[] {
  if (kind === 'background') return [{ block: 'image.background', span: 'row', height: 'full', bg: true }];
  if (kind === 'copy') return copyOf ? [...copyOf] : [];
  return [];
}

/**
 * The block screens the panel routes and lists: the usable modules' factory screens that are not removed (their own
 * path and title), then the organization's created screens (`/p/<id>`, their literal title as `label`). Each PageSpec
 * draws its screen with `make(id, title, defaults)`, injected so this stays pure and loadable by node --test. Pure.
 */
export function screenPages(
  modules: ModuleManifest[],
  statuses: Record<string, ModuleStatus>,
  pagesState: PagesState,
  make: (id: string, title: string, defaults: ScreenEntry[], literal?: boolean) => ComponentType,
): PageSpec[] {
  const removed = new Set(pagesState.removed);
  const seen = new Set<string>();
  const pages: PageSpec[] = [];
  for (const m of modules) {
    if (!isUsable(statuses[m.id])) continue;
    for (const s of m.screens ?? []) {
      if (removed.has(s.id)) continue;
      if (seen.has(s.path)) {
        console.warn(`screenPages: repeated route "${s.path}" for screen "${s.id}" of module "${m.id}"; ignored`);
        continue;
      }
      seen.add(s.path);
      pages.push({
        id: s.id, path: s.path, title: s.title, icon: s.icon, hiddenInMenu: s.hiddenInMenu,
        screen: { kind: 'factory', module: m.id },
        Component: make(s.id, s.title, s.defaults),
      });
    }
  }
  for (const c of pagesState.created) {
    const path = `/p/${c.id}`;
    if (seen.has(path)) continue;
    seen.add(path);
    pages.push({
      id: c.id, path, title: c.title, label: c.title, icon: c.icon,
      screen: { kind: 'created', module: 'html-modules' },
      Component: make(c.id, c.title, [], true),
    });
  }
  return pages;
}
