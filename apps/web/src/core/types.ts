/**
 * Contract between the core and the modules: what a module manifest declares and what a block receives.
 * Pure: no React here. The UI layer provides the real component, node and icon types.
 */

/** A component type: the UI layer fills in the real one (e.g. React's `ComponentType`). */
export type ComponentType<P = unknown> = (props: P) => unknown;

/** Renderable content: the UI layer fills in the real one (e.g. React's `ReactNode`). */
export type ReactNode = unknown;

/** Icon name: a plain string; the icon set is chosen by the UI layer. */
export type IconName = string;

import type { BlockInfo, BlockSettings, ZoneId } from './layout';
import type { BlockSettings as ScreenSettings } from './blockSettings';
import type { ScreenEntry } from './screenLayout';
import type { ModuleInfo } from './moduleRegistry';
import type { OptionSpec, OptionValues } from './settingsSchema';
import type { LayoutPreset } from './presets';

/** What the current page hands to the layout: its title area, its own buttons, and content for page blocks by id. */
export interface PageSlots { center?: ReactNode; actions?: ReactNode; wideActions?: boolean; blocks?: Record<string, ReactNode> }

export interface BlockProps {
  /** Block options (how this piece looks), already cleaned against its schema. */
  settings: BlockSettings;
  /** Options of the module that owns the block (how it works). */
  moduleOptions: OptionValues;
  page: PageSlots;
  /** The block sits in a vertical zone (left or right) instead of a bar (top or bottom). */
  vertical: boolean;
  /** Where it sits, so a block can draw itself for that place (e.g. navigation as tabs at the bottom). */
  zone: ZoneId;
}

export interface BlockSpec extends BlockInfo {
  /** i18n keys. */
  title: string;
  description?: string;
  settings?: OptionSpec[];
  /** Its own options (⚙), drawn above the schema fields with the copy's current value; changes merge into its settings. */
  Settings?: ComponentType<{ value: ScreenSettings; onChange: (patch: ScreenSettings) => void }>;
  /** In the top bar, takes the free space before it (e.g. the page buttons sit at the right end). */
  push?: boolean;
  /** The block has its own «Edit interface» button; with none of these visible, the core shows a corner ✏. */
  opensEditor?: boolean;
  /** Shows what the current page supplies under this block id (see pageBlock); absent on other pages. */
  fromPage?: boolean;
  /** Not available on phones: hidden in the mobile layout, «Desktop only» in the block list. */
  desktopOnly?: boolean;
  Component: ComponentType<BlockProps>;
}

export type ModuleCategory = 'interface' | 'operation';

/**
 * A screen a module brings to the panel. The core turns each one into a route (App.tsx) and a navigation
 * entry (useNavSections) while the module is usable. `fullscreen` shows it without the side bar or the header.
 */
export interface PageSpec {
  /** Unique id of the page within its module. */
  id: string;
  /** Route path, e.g. "/assistant". */
  path: string;
  /** i18n key for the navigation title. */
  title: string;
  /** Literal title, already in the user's language (created screens); wins over `title` when shown. */
  label?: string;
  icon: IconName;
  /** Rendered on its own, without the side bar or the header (see AppLayout). */
  fullscreen?: boolean;
  /** Starts hidden from the menu; each person can show it from Settings › Modules (core/menuVisibility.ts). */
  hiddenInMenu?: boolean;
  /** Set on block screens the core turns into routes: factory (a module's `screens`) or created by an admin. */
  screen?: { kind: 'factory' | 'created'; module: string };
  Component: ComponentType;
}

/**
 * A block screen a module brings to the panel (core/createdPages.ts turns each into a PageSpec while the module is
 * usable and the screen is not removed). `defaults` is the arrangement used when nobody saved one.
 */
export interface ScreenTemplate {
  /** Unique id of the screen; also the key of its saved arrangement (`screen:<id>`). */
  id: string;
  /** Route path, e.g. "/map". */
  path: string;
  /** i18n key for the navigation title. */
  title: string;
  icon: IconName;
  /** Starts hidden from the menu (the map comes hidden); each person can show it. */
  hiddenInMenu?: boolean;
  /** The arrangement used when neither the person nor the organization saved one. */
  defaults: ScreenEntry[];
}

/** A block that can go on a block screen (core/ui/BlockScreen.tsx). */
export interface ScreenBlockSpec {
  /** Unique among all screen blocks, e.g. "example.html". */
  id: string;
  /** i18n key. */
  title: string;
  description?: string;
  /** Smallest height that still works (e.g. a map: 'm'); smaller choices are disabled. Default: 'auto'. */
  minHeight?: 's' | 'm' | 'l';
  /** The block can be added several times; each copy gets its own id (`hello.text`, `hello.text~2`…) and settings. */
  multiple?: boolean;
  /** i18n key of the group it belongs to in the picker; defaults to the module's name. */
  group?: string;
  /** i18n key of extra words to find it by, separated by commas. */
  keywords?: string;
  /** Its own options (⚙), drawn declaratively with OptionField when there is no `Settings`. */
  options?: OptionSpec[];
  /** Data sources it reads ('notes', 'samples'…), shown in the picker. */
  reads?: string[];
  /** Its own options (⚙), drawn with the copy's current value; changes go back through `onChange`. */
  Settings?: ComponentType<{ value: ScreenSettings; onChange: (patch: ScreenSettings) => void }>;
  /** Draws the block; `settings` are this copy's own options (absent on a copy that has none). */
  Component: ComponentType<{ settings?: ScreenSettings }>;
}

/** Who opens Settings: decides which module tabs they see. */
export interface SettingsViewer {
  isSuperuser: boolean;
  isReseller: boolean;
  /** Role in the organization, e.g. "admin" or "operator" (any case). */
  role: string;
}

/** A tab a module adds to Settings while it is usable (core/settingsTabs.ts). */
export interface SettingsTabSpec {
  /** Unique among the tabs; also the ?tab= value in the address. */
  id: string;
  /** i18n key; a function when the title depends on who looks (e.g. «Licenses» or «My licenses»). */
  title: string | ((viewer: SettingsViewer) => string);
  icon: IconName;
  /** Position after the fixed tabs (General, Appearance, Modules); lower goes first. */
  order?: number;
  /** Who sees the tab; without it, everyone. */
  visible?: (viewer: SettingsViewer) => boolean;
  Component: ComponentType;
}

/** From module.json: theme, panel (screen only) or platform (has a server part). */
export type ModuleType = 'theme' | 'panel' | 'platform';

export interface ModuleManifest extends ModuleInfo {
  type?: ModuleType;
  /** i18n keys for the name and the description. */
  name: string;
  description: string;
  version: string;
  category: ModuleCategory;
  settings?: OptionSpec[];
  blocks: BlockSpec[];
  /** Screens the module adds to the panel (routes + navigation) while it is usable. */
  pages?: PageSpec[];
  /** Block screens the module brings (e.g. the map); the core turns each into a route and a menu entry. */
  screens?: ScreenTemplate[];
  /** Blocks the module offers to block screens while it is usable. */
  screenBlocks?: ScreenBlockSpec[];
  /** Tabs the module adds to Settings while it is usable. */
  settingsTabs?: SettingsTabSpec[];
  /** Saves the module as a file (a .zip), offered as «Download» on its card in Modules. */
  download?: () => Promise<void>;
  /** Interface presets the module adds to the editor (core/presets.ts). */
  presets?: LayoutPreset[];
  /** The module's own configuration screen (⚙ in Modules), shown instead of the generated options dialog. */
  Config?: ComponentType;
}
