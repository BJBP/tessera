/**
 * Block UI state: module catalog, which modules are on, their options, the saved layout and the edit draft.
 * Created once with the catalog and a storage port; screens read it through UiContext.
 */
import { createStore } from 'zustand';
import { defaultDeviceLayout, parseLayout, type Device, type DeviceLayout, type Layout } from '../layout';
import { disableModule, enableModule, parseModuleState, type ModuleState } from '../moduleRegistry';
import { cleanValues, type OptionValues } from '../settingsSchema';
import type { UiStateStore } from '../ports';
import { applyPreset, newPresetId, parseUserPresets, presetFromLayout, type LayoutPreset } from '../presets';
import { parseMenuChoices, setMenuChoice, type MenuChoices } from '../menuVisibility';
import { parsePages, type PagesState } from '../createdPages';
import type { BlockSpec, ModuleManifest } from '../types';
import type { SharedItems, SharedStatus } from '../sharedState';
import type { SharedSaveError } from '../sharedSync';

export interface UiState {
  modules: ModuleManifest[];
  /** The organization's arrangement of each block screen (raw JSON by screen id; core/screenLayout.ts reads it). */
  screens: Record<string, string>;
  /** Saves the organization's arrangement of a screen (sent to the server by sharedSync when allowed). */
  saveOrgScreen: (id: string, raw: string) => void;
  /** The organization's menu choices (the `menu` shared key): path → shown in the menu. */
  orgMenu: MenuChoices;
  /** The organization's created and removed block screens (the `pages` shared key). */
  pagesState: PagesState;
  /** Sets the organization's menu choice for a path (null removes it, back to «Default»). */
  setOrgMenuChoice: (path: string, value: boolean | null) => void;
  /** Saves the organization's pages state (created/removed screens). */
  savePages: (next: PagesState) => void;
  blocks: BlockSpec[];
  /** Block id → id of the module that owns it. */
  blockModule: Record<string, string>;
  moduleState: ModuleState;
  options: Record<string, OptionValues>;
  layout: Layout;
  /** The screen being edited: device, draft layout and optional style; null when not editing. */
  editing: null | { device: Device; draft: Layout; style?: string };
  /** Presets of the modules, then the user's own. */
  presets: LayoutPreset[];
  userPresets: LayoutPreset[];
  applyPresetToDraft: (id: string) => void;
  /** Saves the draft as the user's preset; returns its id. */
  savePreset: (title: string) => string;
  deletePreset: (id: string) => void;
  /** Chosen visual style id (core/glass.ts); null = the default look. */
  style: string | null;
  setStyle: (id: string) => void;
  setModuleEnabled: (id: string, on: boolean) => void;
  saveModuleOptions: (id: string, values: OptionValues) => void;
  /** Organization copy of modules and options: status, and whether this user may change it. */
  shared: { status: SharedStatus; canEdit: boolean };
  /** A save the server refused (422, e.g. MOD0xx): the panel puts the switch back and shows `detail.message`. */
  saveError: SharedSaveError | null;
  /** Takes the organization's values (they win over this browser's) and keeps them as the local copy. */
  applyShared: (items: SharedItems, canEdit: boolean) => void;
  setSharedStatus: (status: SharedStatus) => void;
  setSaveError: (error: SharedSaveError | null) => void;
  startEdit: (device: Device) => void;
  setEditDevice: (device: Device) => void;
  /** Open function of the block screen on screen (Example, Mapa…); null on every other page. */
  screenEditor: null | (() => void);
  /** Registers (or clears with null) the open function of the block screen being shown. */
  setScreenEditor: (fn: null | (() => void)) => void;
  /** A phone tab bar with «More» is shown, so «Edit screen» lives there instead of on the screen. */
  editInMenu: boolean;
  setEditInMenu: (on: boolean) => void;
  /** Device to edit the frame for while the «What do you want to edit?» dialog is open; null = closed. */
  chooser: Device | null;
  /** Opens the frame editor, or asks screen-vs-frame first when a block screen is on screen. */
  requestEdit: (device: Device) => void;
  closeChooser: () => void;
  updateDraft: (change: (layout: DeviceLayout) => DeviceLayout) => void;
  resetDraft: () => void;
  cancelEdit: () => void;
  saveEdit: () => void;
}

export type UiStore = ReturnType<typeof createUiStore>;

/** The local copy of the organization's screens: { id: raw JSON }; anything else is dropped. */
function parseScreens(raw: string | null): Record<string, string> {
  try {
    const v = JSON.parse(raw ?? '{}') as unknown;
    if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
    return Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, x]) => typeof x === 'string')) as Record<string, string>;
  } catch { return {}; }
}

export function createUiStore(modules: ModuleManifest[], storage: UiStateStore) {
  const blocks = modules.flatMap((m) => m.blocks);
  const blockModule = Object.fromEntries(modules.flatMap((m) => m.blocks.map((b) => [b.id, m.id])));
  const options = Object.fromEntries(modules.map((m) => {
    let raw: unknown = null;
    try { raw = JSON.parse(storage.read(`options:${m.id}`) ?? 'null'); } catch { raw = null; }
    return [m.id, cleanValues(m.settings ?? [], raw)];
  }));

  return createStore<UiState>()((set, get) => {
    const saveState = (moduleState: ModuleState) => {
      storage.write('modules', JSON.stringify(moduleState));
      set({ moduleState });
    };
    const withDraft = (fn: (e: NonNullable<UiState['editing']>) => UiState['editing']) => {
      const e = get().editing;
      if (e) set({ editing: fn(e) });
    };
    return {
      modules,
      blocks,
      blockModule,
      moduleState: parseModuleState(storage.read('modules'), modules),
      options,
      layout: parseLayout(storage.read('layout'), blocks),
      screens: parseScreens(storage.read('screens')),
      saveOrgScreen: (id, raw) => {
        const next = { ...get().screens, [id]: raw };
        storage.write('screens', JSON.stringify(next));
        set({ screens: next });
      },
      orgMenu: parseMenuChoices(storage.read('menu')),
      pagesState: parsePages(storage.read('pages')),
      setOrgMenuChoice: (path, value) => {
        const next = setMenuChoice(get().orgMenu, path, value);
        storage.write('menu', JSON.stringify(next));
        set({ orgMenu: next });
      },
      savePages: (next) => {
        storage.write('pages', JSON.stringify(next));
        set({ pagesState: next });
      },
      editing: null,
      screenEditor: null,
      editInMenu: false,
      chooser: null,
      style: storage.read('style'),
      presets: modules.flatMap((m) => m.presets ?? []),
      userPresets: parseUserPresets(storage.read('presets')),
      applyPresetToDraft: (id) => {
        const p = [...get().presets, ...get().userPresets].find((x) => x.id === id);
        if (p) withDraft((e) => ({ ...e, draft: applyPreset(p, blocks, e.draft), style: p.style ?? e.style }));
      },
      savePreset: (title) => {
        const { editing, style, userPresets } = get();
        const id = newPresetId(userPresets);
        const next = [...userPresets, presetFromLayout(id, title.trim(), editing?.draft ?? get().layout, editing?.style ?? style)];
        storage.write('presets', JSON.stringify(next));
        set({ userPresets: next });
        return id;
      },
      deletePreset: (id) => {
        const next = get().userPresets.filter((p) => p.id === id);
        storage.write('presets', JSON.stringify(next));
        set({ userPresets: next });
      },
      setStyle: (id) => { storage.write('style', id); set({ style: id }); },
      shared: { status: 'local', canEdit: true },
      saveError: null,
      applyShared: (items, canEdit) => {
        const next: Partial<UiState> = { shared: { status: 'synced', canEdit } };
        if (items['modules'] !== undefined) {
          storage.write('modules', items['modules']);
          next.moduleState = parseModuleState(items['modules'], modules);
        }
        const opts = { ...get().options };
        for (const m of modules) {
          const raw = items[`options:${m.id}`];
          if (raw === undefined) continue;
          storage.write(`options:${m.id}`, raw);
          let parsed: unknown = null;
          try { parsed = JSON.parse(raw); } catch { parsed = null; }
          opts[m.id] = cleanValues(m.settings ?? [], parsed);
        }
        const screens = { ...get().screens };
        for (const [key, raw] of Object.entries(items)) if (key.startsWith('screen:')) screens[key.slice(7)] = raw;
        storage.write('screens', JSON.stringify(screens));
        let orgMenu = get().orgMenu;
        if (items['menu'] !== undefined) {
          storage.write('menu', items['menu']);
          orgMenu = parseMenuChoices(items['menu']);
        }
        let pagesState = get().pagesState;
        if (items['pages'] !== undefined) {
          storage.write('pages', items['pages']);
          pagesState = parsePages(items['pages']);
        }
        set({ ...next, options: opts, screens, orgMenu, pagesState });
      },
      setSharedStatus: (status) => set({ shared: { ...get().shared, status } }),
      setSaveError: (error) => set({ saveError: error }),
      setModuleEnabled: (id, on) => {
        const { moduleState } = get();
        saveState(on ? enableModule(moduleState, modules, id) : disableModule(moduleState, modules, id));
      },
      saveModuleOptions: (id, values) => {
        const m = modules.find((x) => x.id === id);
        const clean = cleanValues(m?.settings ?? [], values);
        storage.write(`options:${id}`, JSON.stringify(clean));
        set({ options: { ...get().options, [id]: clean } });
      },
      // Already editing: keep the draft (a second «Edit interface» must not throw the changes away).
      startEdit: (device) => { if (!get().editing) set({ editing: { device, draft: get().layout } }); },
      setEditDevice: (device) => withDraft((e) => ({ ...e, device })),
      setScreenEditor: (fn) => set({ screenEditor: fn }),
      setEditInMenu: (on) => set({ editInMenu: on }),
      requestEdit: (device) => { if (get().screenEditor) set({ chooser: device }); else get().startEdit(device); },
      closeChooser: () => set({ chooser: null }),
      updateDraft: (change) => withDraft((e) => ({ ...e, draft: { ...e.draft, [e.device]: change(e.draft[e.device]) } })),
      resetDraft: () => withDraft((e) => ({ ...e, draft: { ...e.draft, [e.device]: defaultDeviceLayout(blocks, e.device) } })),
      cancelEdit: () => set({ editing: null }),
      saveEdit: () => {
        const e = get().editing;
        if (!e) return;
        storage.write('layout', JSON.stringify(e.draft));
        if (e.style !== undefined) storage.write('style', e.style);
        set({ layout: e.draft, editing: null, ...(e.style !== undefined ? { style: e.style } : {}) });
      },
    };
  });
}
