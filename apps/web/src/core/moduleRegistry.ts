/**
 * Module registry (application, pure): which modules are on, what turning one on or off drags along, and the
 * status shown in Settings › Modules. Receives plain module descriptions; returns new on/off states.
 */

export interface ModuleInfo {
  id: string;
  /** Base modules (top bar, navigation) are configured or replaced, never turned off. */
  base?: boolean;
  enabledByDefault?: boolean;
  /** Ids of modules this one needs. */
  requires?: string[];
  /** License feature (lib/feature_registry.ts) the module needs. */
  licenseFeature?: string;
}
export type ModuleState = Record<string, boolean>;
export type ModuleStatus = 'base' | 'active' | 'inactive' | 'locked';

const byId = (modules: ModuleInfo[]) => new Map(modules.map((m) => [m.id, m]));

/** Requirements, all the way down. */
function requirementsOf(modules: ModuleInfo[], id: string, seen = new Set<string>()): Set<string> {
  for (const r of byId(modules).get(id)?.requires ?? []) {
    if (!seen.has(r)) { seen.add(r); requirementsOf(modules, r, seen); }
  }
  return seen;
}

/** Modules that need `id`, directly or through others. */
export function dependentsOf(modules: ModuleInfo[], id: string): string[] {
  return modules.filter((m) => m.id !== id && requirementsOf(modules, m.id).has(id)).map((m) => m.id);
}

/** Stored state, with base modules always on and a module whose requirement is off turned off too. */
export function parseModuleState(raw: string | null, modules: ModuleInfo[]): ModuleState {
  let v: Record<string, unknown> = {};
  try { v = raw ? JSON.parse(raw) ?? {} : {}; } catch { v = {}; }
  const state: ModuleState = {};
  for (const m of modules) {
    state[m.id] = m.base ? true : typeof v[m.id] === 'boolean' ? v[m.id] as boolean : m.enabledByDefault ?? true;
  }
  for (const m of modules) {
    if ([...requirementsOf(modules, m.id)].some((r) => state[r] === false)) state[m.id] = false;
  }
  // Modules the panel does not know (platform modules) are kept, so saving never erases them.
  for (const [id, on] of Object.entries(v)) if (!(id in state) && typeof on === 'boolean') state[id] = on;
  return state;
}

/** A platform module is on unless the organization turned it off. */
export const isPlatformModuleOn = (state: ModuleState, id: string): boolean => state[id] !== false;

/** Turns a module on together with everything it needs. */
export function enableModule(state: ModuleState, modules: ModuleInfo[], id: string): ModuleState {
  const next = { ...state, [id]: true };
  for (const r of requirementsOf(modules, id)) next[r] = true;
  return next;
}

/** Turns a module off together with everything that needs it. Base modules stay on. */
export function disableModule(state: ModuleState, modules: ModuleInfo[], id: string): ModuleState {
  if (byId(modules).get(id)?.base) return state;
  const next = { ...state, [id]: false };
  for (const d of dependentsOf(modules, id)) if (!byId(modules).get(d)?.base) next[d] = false;
  return next;
}

/** `hasFeature` answers true while the licenses are still unknown, so nothing locks by mistake. */
export function moduleStatus(m: ModuleInfo, state: ModuleState, hasFeature: (f: string) => boolean): ModuleStatus {
  if (m.licenseFeature && !hasFeature(m.licenseFeature)) return 'locked';
  if (m.base) return 'base';
  return state[m.id] ? 'active' : 'inactive';
}

export const isUsable = (s: ModuleStatus): boolean => s === 'base' || s === 'active';
