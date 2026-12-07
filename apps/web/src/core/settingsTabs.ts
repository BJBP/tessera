/**
 * Tabs the usable modules add to Settings, for one viewer. The fixed tabs (General, Appearance, Modules) stay in
 * pages/Settings.tsx; everything else comes from here, so turning a module off removes its tabs too.
 */
import { isUsable, type ModuleStatus } from './moduleRegistry.ts';
import type { ModuleManifest, SettingsTabSpec, SettingsViewer } from './types.ts';

/** Usable modules' tabs the viewer may see, by `order` (then catalog order). Repeated ids keep the first. Pure. */
export function settingsTabs(modules: ModuleManifest[], statuses: Record<string, ModuleStatus>, viewer: SettingsViewer): SettingsTabSpec[] {
  const seen = new Set<string>();
  const tabs: SettingsTabSpec[] = [];
  for (const m of modules) {
    if (!isUsable(statuses[m.id])) continue;
    for (const tab of m.settingsTabs ?? []) {
      if (seen.has(tab.id) || (tab.visible && !tab.visible(viewer))) continue;
      seen.add(tab.id);
      tabs.push(tab);
    }
  }
  return tabs.map((tab, i) => ({ tab, i })).sort((a, b) => (a.tab.order ?? 0) - (b.tab.order ?? 0) || a.i - b.i).map((x) => x.tab);
}

/** Key of a Settings tab in the person's 👁 choices (core/menuVisibility.ts), apart from page paths. */
export const settingsTabKey = (id: string): string => `settings:${id}`;

/** The tab's i18n key for this viewer. */
export const settingsTabTitle = (tab: SettingsTabSpec, viewer: SettingsViewer): string =>
  typeof tab.title === 'function' ? tab.title(viewer) : tab.title;
