/**
 * Pages a module brings to the panel (pure): the pages of the usable modules, in catalog order, with no
 * repeated route. If two modules declare the same path the first one wins and the rest are warned about.
 */
import { isUsable, type ModuleStatus } from './moduleRegistry.ts';
import type { ModuleManifest, PageSpec } from './types.ts';

export function modulePages(modules: ModuleManifest[], statuses: Record<string, ModuleStatus>): PageSpec[] {
  const seen = new Set<string>();
  const pages: PageSpec[] = [];
  for (const m of modules) {
    if (!isUsable(statuses[m.id])) continue;
    for (const page of m.pages ?? []) {
      if (seen.has(page.path)) {
        console.warn(`modulePages: repeated route "${page.path}" from module "${m.id}"; ignored`);
        continue;
      }
      seen.add(page.path);
      pages.push(page);
    }
  }
  return pages;
}
