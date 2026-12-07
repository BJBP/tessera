/**
 * Public entry of the pure core. Modules and screens import from here only.
 * Everything here is React-free and loads with `node --test`.
 */

// --- types ---
export type { ComponentType, ReactNode, IconName } from './types';
export type { PageSlots, BlockProps, BlockSpec, ModuleCategory, ModuleManifest, PageSpec, ScreenTemplate, ScreenBlockSpec, SettingsTabSpec, SettingsViewer, ModuleType } from './types';

// --- options ---
export type { OptionSpec, OptionValues, OptionError } from './settingsSchema';
export { defaultsOf, errorOf, validate, cleanValues } from './settingsSchema';

// --- per-block settings ---
export type { BlockSettings } from './screenLayout';
export { parseBlockSettings } from './screenLayout';
export { mergeBlockSettings } from './blockSettings';

// --- block catalog ---
export type { CatalogBlock } from './blockCatalog';
export { normalize, searchBlocks, groupBlocks } from './blockCatalog';

// --- block layout (zones, devices) ---
export { ZONES, PAGE_ZONES, DEVICES, defaultDeviceLayout, normalizeDeviceLayout, copyName, addCopy, removeCopy, copyActions, parseLayout, zoneBlocks, moveBlock, shiftBlock, setHidden, setBlockSettings } from './layout';
export type { ZoneId, Device, DeviceLayout, Layout, BlockInfo, Placement } from './layout';

// --- block screens ---
export { SPANS, HEIGHTS, HEIGHT_PX, INSTANCE_SEP, SHEET_STARTS, LOOK_EFFECTS, SCREEN_ENTRY, baseOf, newInstanceId, usedIds, columnsFor, spansFor, parseScreen, moveEntry, moveBefore, setHeight, setTitleHidden, screenTitleHidden, setScreenTitleHidden, setSheetStart, addEntry, removeEntry, setSpan, setEntrySettings, heightAllowed, effectiveHeight, isScreenEntry } from './screenLayout';
export type { Span, Height, Look, ScreenEntry, SheetStart } from './screenLayout';
export { parseLook } from './screenLayout';

// --- floating blocks over a background ---
export { ANCHORS, COMPACT_BACKGROUND_WIDTH, isCompactBackground, anchorFlex, parseAnchors, blocksOnTop, addOnTop, removeOnTop, moveOnTop, shiftOnTop, setAnchorMode, setOnTop, setOnTopSettings, lookOf, fraction, coversTooMuch, isSmall, phoneLayout, sideCover } from './screenBackground';
export type { Anchor, FloatSize, PhoneMode, OnTop, AnchorSlot, Anchors } from './screenBackground';

// --- organization's pages (created / removed) ---
export { parsePages, newPageId, freeIcons, startLayout, screenPages } from './createdPages';
export type { CreatedPage, PagesState, StartKind } from './createdPages';

// --- menu visibility (default / org / you) ---
export { isPageInMenu, menuState, parseMenuChoices, getMenuChoicesRaw, subscribeMenuChoices, setMenuChoice, setPageInMenu, clearPageInMenu } from './menuVisibility';
export type { MenuChoices, MenuLevel } from './menuVisibility';

// --- module.json data ---
export { fromModuleJson } from './moduleJson';
export type { ModuleJsonMeta, ModuleManifestData } from './moduleJson';

// --- module kind ---
export { moduleKind, MODULE_KINDS } from './moduleKind';
export type { ModuleKind } from './moduleKind';

// --- module options ---
export { EMPTY_OPTIONS, moduleOptionsOf } from './moduleOptions';

// --- module registry ---
export { isPlatformModuleOn, isUsable, moduleStatus } from './moduleRegistry';
export type { ModuleInfo, ModuleState, ModuleStatus } from './moduleRegistry';

// --- module pages ---
export { modulePages } from './modulePages';

// --- interface presets ---
export { applyPreset, visibleZones, matchingPreset, presetFromLayout, parseUserPresets, newPresetId } from './presets';
export type { LayoutPreset, PresetZones } from './presets';

// --- shared organization state ---
export { sharedItems, changedItems, EMPTY_SHARED } from './sharedState';
export type { SharedItems, SharedStatus } from './sharedState';

// --- shared state sync with the server ---
export { startSharedSync } from './sharedSync';
export type { SharedStatePort, SharedSaveError, UiStore, UiStoreState } from './sharedSync';

// --- UI state store (localStorage) ---
export { localUiStore } from './storage/localUiStore';

// --- ports ---
export type { UiStateKey, UiStateStore, ModuleDataPort } from './ports';

// --- panel surface (solid / glass / curved) ---
export { panelEffect, glassStyle, DEFAULT_EFFECT, DEFAULT_ALPHA, DEFAULT_BLUR, lensSupported } from './glass';
export type { PanelEffect } from './glass';
