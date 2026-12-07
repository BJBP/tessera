/**
 * Panel state shared by the whole organization (pure): which modules are on (`modules`), each module's options
 * (`options:<id>`) and the organization's arrangement of each block screen (`screen:<id>`), as the strings the server keeps. The layout, the style and the presets stay per browser.
 */
import type { ModuleState } from './moduleRegistry.ts';
import type { OptionValues } from './settingsSchema.ts';
import type { MenuChoices } from './menuVisibility.ts';
import type { PagesState } from './createdPages.ts';

export type SharedItems = Record<string, string>;

/** Whether the panel reads the organization's copy: synced, or the local copy because the server failed. */
export type SharedStatus = 'local' | 'synced' | 'offline';

/** The shared keys of a state, serialized as the server stores them. */
export function sharedItems(
  moduleState: ModuleState,
  options: Record<string, OptionValues>,
  screens: Record<string, string> = {},
  orgMenu: MenuChoices = {},
  pagesState: PagesState = { created: [], removed: [] },
): SharedItems {
  const items: SharedItems = { modules: JSON.stringify(moduleState) };
  for (const [id, values] of Object.entries(options)) items[`options:${id}`] = JSON.stringify(values);
  for (const [id, raw] of Object.entries(screens)) items[`screen:${id}`] = raw;
  // Only write these when they hold something, so an untouched organization stores no empty value.
  if (Object.keys(orgMenu).length) items['menu'] = JSON.stringify(orgMenu);
  if (pagesState.created.length || pagesState.removed.length) items['pages'] = JSON.stringify(pagesState);
  return items;
}

/** What an emptied optional key is sent as (sharedItems leaves it out when it holds nothing). */
export const EMPTY_SHARED: Readonly<Record<string, string>> = { menu: '{}', pages: '{"created":[],"removed":[]}' };

/** Keys whose value differs between two snapshots (new keys included). An optional key that held something and is
 *  now empty (e.g. the last menu choice put back to «As the organization») is sent empty, so the server does not keep the old one. */
export function changedItems(before: SharedItems, after: SharedItems): SharedItems {
  const changes = Object.fromEntries(Object.entries(after).filter(([key, value]) => before[key] !== value));
  for (const key of Object.keys(before)) {
    if (!(key in after) && key in EMPTY_SHARED && before[key] !== EMPTY_SHARED[key]) changes[key] = EMPTY_SHARED[key];
  }
  return changes;
}
