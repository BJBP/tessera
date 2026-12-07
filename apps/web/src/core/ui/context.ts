/**
 * Hooks that connect screens to the block UI state: the store from context, the current device,
 * and which blocks can be shown (their module is on and licensed).
 */
import { createContext, useContext, useMemo, useSyncExternalStore } from 'react';
import { useStore as useZustand } from 'zustand';
import type { Device, Placement } from '../layout';
import { isUsable, moduleStatus, type ModuleStatus } from '../moduleRegistry';
import { moduleOptionsOf } from '../moduleOptions';
import type { OptionValues } from '../settingsSchema';
import type { UiState, UiStore } from './uiStore';

export const UiContext = createContext<UiStore | null>(null);

export function useUi<T>(select: (s: UiState) => T): T {
  const store = useContext(UiContext);
  if (!store) throw new Error('useUi needs a UiContext provider');
  return useZustand(store, select);
}

const MOBILE_QUERY = '(max-width: 767px)';
const subscribeMedia = (cb: () => void) => {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};

export function useDevice(): Device {
  return useSyncExternalStore(subscribeMedia, () => (window.matchMedia(MOBILE_QUERY).matches ? 'mobile' : 'desktop'));
}

/** Module id → status, given the licenses the app knows. */
export function useModuleStatuses(hasFeature: (f: string) => boolean): Record<string, ModuleStatus> {
  const modules = useUi((s) => s.modules);
  const state = useUi((s) => s.moduleState);
  return useMemo(() => Object.fromEntries(modules.map((m) => [m.id, moduleStatus(m, state, hasFeature)])),
    [modules, state, hasFeature]);
}

export { isUsable };

/** Where a block the page draws itself sits (zone, hidden), for the device shown: the draft while editing, else the
 * saved layout. Takes the store directly: the page sits outside the layout's context provider. */
export function usePlacement(store: UiStore, blockId: string, device: Device): Placement | undefined {
  return useZustand(store, (s) => (s.editing?.draft ?? s.layout)[s.editing?.device ?? device].find((p) => p.block === blockId));
}

/** Block ids in the layout's order for the device shown (e.g. the phone's block switcher). Joined so the selection stays stable. */
export function useBlockOrder(store: UiStore, device: Device): string[] {
  const joined = useZustand(store, (s) => (s.editing?.draft ?? s.layout)[s.editing?.device ?? device].map((p) => p.block).join(','));
  return useMemo(() => (joined ? joined.split(',') : []), [joined]);
}

/** Every placement for the device shown (the draft while editing, else the saved layout), in layout order. Joined
 * into JSON so the parsed array keeps a stable reference between renders. */
export function usePlacements(store: UiStore, device: Device): Placement[] {
  const joined = useZustand(store, (s) => JSON.stringify((s.editing?.draft ?? s.layout)[s.editing?.device ?? device]));
  return useMemo(() => JSON.parse(joined) as Placement[], [joined]);
}

/** Options of a module (how it works), for a screen that draws itself outside a block — a fullscreen page
 * has no BlockProps. Takes the store directly, like usePlacement: the page sits outside the layout's provider. */
export function useModuleOptions(store: UiStore, moduleId: string): OptionValues {
  return useZustand(store, (s) => moduleOptionsOf(s, moduleId));
}
