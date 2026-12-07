/**
 * Block layout (domain, pure): which block sits in which zone, in what order, and whether it is hidden.
 * Receives plain data (no React, no storage) and returns new layouts; one list of placements per device.
 */
import { baseOf, newInstanceId, INSTANCE_SEP } from './screenLayout.ts';

/** pageLeft / pageRight sit over the page (e.g. the map); the page draws what is placed there, the core only edits it. */
/** bottom: a bar under the page (the phone's tabs). */
export const ZONES = ['top', 'left', 'right', 'bottom', 'pageLeft', 'pageRight'] as const;
export type ZoneId = typeof ZONES[number];
export const PAGE_ZONES: readonly ZoneId[] = ['pageLeft', 'pageRight'];
export type Device = 'desktop' | 'mobile';
export const DEVICES: Device[] = ['desktop', 'mobile'];

export type BlockSettings = Record<string, unknown>;
export interface Placement { block: string; zone: ZoneId; hidden: boolean; settings: BlockSettings }
/** Order inside a zone is the order of the list. Every known block appears once; "removed" means hidden. */
export type DeviceLayout = Placement[];
export interface Layout { desktop: DeviceLayout; mobile: DeviceLayout }

/** What the layout needs to know about a block. mobileZone: its default zone on phones, when not defaultZone.
 *  mobileHidden: starts hidden on phones only. */
export interface BlockInfo { id: string; zones: readonly ZoneId[]; defaultZone: ZoneId; mobileZone?: ZoneId; defaultHidden?: boolean; mobileHidden?: boolean; multiple?: boolean }

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const defaultZoneOf = (b: BlockInfo, device: Device): ZoneId => (device === 'mobile' && b.mobileZone) || b.defaultZone;
const defaultPlacement = (b: BlockInfo, device: Device): Placement =>
  ({ block: b.id, zone: defaultZoneOf(b, device), hidden: !!b.defaultHidden || (device === 'mobile' && !!b.mobileHidden), settings: {} });

export function defaultDeviceLayout(blocks: BlockInfo[], device: Device = 'desktop'): DeviceLayout {
  return blocks.map((b) => defaultPlacement(b, device));
}

/** Stored placements checked against the known blocks: unknown ids are dropped, duplicates keep the first, a zone
 *  the block does not accept falls back to its default, and blocks missing from the copy (new modules) are added.
 *  A copy id (`base~n`) is checked against its base block; copies are kept only when already stored (never added). */
export function normalizeDeviceLayout(raw: unknown, blocks: BlockInfo[], device: Device = 'desktop'): DeviceLayout {
  const byId = new Map(blocks.map((b) => [b.id, b]));
  const seen = new Set<string>();
  const out: DeviceLayout = [];
  for (const p of Array.isArray(raw) ? raw : []) {
    if (!isRecord(p)) continue;
    const id = String(p['block']);
    const base = byId.get(baseOf(id));
    // A copy needs a `multiple` base; the base itself needs no such flag. Unknown blocks are dropped.
    if (!base || (id !== base.id && !base.multiple)) continue;
    if (seen.has(id)) continue;
    const zone = base.zones.includes(p['zone'] as ZoneId) ? p['zone'] as ZoneId : defaultZoneOf(base, device);
    seen.add(id);
    out.push({ block: id, zone, hidden: p['hidden'] === true, settings: isRecord(p['settings']) ? p['settings'] : {} });
  }
  for (const b of blocks) if (!seen.has(b.id)) out.push(defaultPlacement(b, device));
  return out;
}

/** Visible name of a copy: the base's name plus « 2», « 3»… (the base keeps its plain name). */
export function copyName(baseName: string, id: string): string {
  const at = id.indexOf(INSTANCE_SEP);
  return at < 0 ? baseName : `${baseName} ${id.slice(at + 1)}`;
}

/** Adds a copy of a `multiple` block at the end of `zone` (visible, no settings of its own). A base that is not
 *  `multiple`, an unknown block or a zone it does not accept leave the layout unchanged. */
export function addCopy(layout: DeviceLayout, blocks: BlockInfo[], baseId: string, zone: ZoneId): DeviceLayout {
  const base = blocks.find((b) => b.id === baseId);
  if (!base || !base.multiple || !base.zones.includes(zone)) return layout;
  const id = newInstanceId(baseId, layout.map((p) => p.block));
  return [...layout, { block: id, zone, hidden: false, settings: {} }];
}

/** Removes a copy (an id with INSTANCE_SEP); the base is never removed here (hide it instead). */
export function removeCopy(layout: DeviceLayout, id: string): DeviceLayout {
  if (id.indexOf(INSTANCE_SEP) < 0) return layout;
  return layout.filter((p) => p.block !== id);
}

/** What «+ Add block» offers for a `multiple` block in `zone`:
 *  'show': neither the base nor any copy is visible → show the base here (moveBlock).
 *  'copy': something is already visible → add a copy here (addCopy).
 *  moveFrom: the first base or copy visible in another zone → also offer moving it here.
 *  null when the block is not `multiple` or does not accept the zone. */
export function copyActions(layout: DeviceLayout, block: BlockInfo, zone: ZoneId): { add: 'show' | 'copy' | null; moveFrom: string | null } {
  if (!block.multiple || !block.zones.includes(zone)) return { add: null, moveFrom: null };
  const visible = layout.filter((p) => !p.hidden && baseOf(p.block) === block.id);
  if (visible.length === 0) return { add: 'show', moveFrom: null };
  const fromOther = visible.find((p) => p.zone !== zone);
  return { add: 'copy', moveFrom: fromOther ? fromOther.block : null };
}

/** Layout from stored JSON; anything missing or broken falls back to the defaults. */
export function parseLayout(raw: string | null, blocks: BlockInfo[]): Layout {
  let v: unknown = null;
  try { v = raw ? JSON.parse(raw) : null; } catch { v = null; }
  const r = isRecord(v) ? v : {};
  return { desktop: normalizeDeviceLayout(r['desktop'], blocks), mobile: normalizeDeviceLayout(r['mobile'], blocks, 'mobile') };
}

export function zoneBlocks(layout: DeviceLayout, zone: ZoneId, includeHidden = false): Placement[] {
  return layout.filter((p) => p.zone === zone && (includeHidden || !p.hidden));
}

/** Moves (and shows) a block in `zone`, before `beforeId` when it is in that zone, else at the end of the zone.
 *  A zone the block does not accept leaves the layout unchanged. */
export function moveBlock(layout: DeviceLayout, blocks: BlockInfo[], id: string, zone: ZoneId, beforeId?: string): DeviceLayout {
  const info = blocks.find((b) => b.id === baseOf(id));
  const current = layout.find((p) => p.block === id);
  if (!info || !current || !info.zones.includes(zone) || beforeId === id) return layout;
  const rest = layout.filter((p) => p.block !== id);
  let at = beforeId ? rest.findIndex((p) => p.block === beforeId && p.zone === zone) : -1;
  if (at < 0) {
    const last = rest.map((p) => p.zone).lastIndexOf(zone);
    at = last < 0 ? rest.length : last + 1;
  }
  rest.splice(at, 0, { ...current, zone, hidden: false });
  return rest;
}

/** One step up (-1) or down (+1) among the visible blocks of its zone; at either end, unchanged. */
export function shiftBlock(layout: DeviceLayout, blocks: BlockInfo[], id: string, delta: -1 | 1): DeviceLayout {
  const current = layout.find((p) => p.block === id);
  if (!current) return layout;
  const siblings = zoneBlocks(layout, current.zone);
  const i = siblings.findIndex((p) => p.block === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= siblings.length) return layout;
  const before = delta < 0 ? siblings[j].block : siblings[j + 1]?.block;
  return moveBlock(layout, blocks, id, current.zone, before);
}

export function setHidden(layout: DeviceLayout, id: string, hidden: boolean): DeviceLayout {
  return layout.map((p) => (p.block === id ? { ...p, hidden } : p));
}

export function setBlockSettings(layout: DeviceLayout, id: string, settings: BlockSettings): DeviceLayout {
  return layout.map((p) => (p.block === id ? { ...p, settings } : p));
}
