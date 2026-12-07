/**
 * Interface presets (domain, pure): a preset says which blocks are visible, where and in what order, on each device,
 * and may fix a visual style. Everything else is hidden. Receives presets, blocks and layouts; returns layouts.
 */
import { ZONES, DEVICES, defaultDeviceLayout, type BlockInfo, type Device, type DeviceLayout, type Layout, type Placement, type ZoneId } from './layout.ts';

/** Visible block ids by zone, in order. */
export type PresetZones = Partial<Record<ZoneId, string[]>>;

export interface LayoutPreset {
  id: string;
  /** i18n keys; for the user's own presets, the text they typed. */
  title: string;
  description: string;
  /** Style id (core/styles.ts) the preset puts on; none = keep the user's. */
  style?: string;
  /** A device left out gets the default layout. */
  layout: Partial<Record<Device, PresetZones>>;
  /** Saved by the user (can be deleted; its title is not an i18n key). */
  own?: boolean;
}

const settingsIn = (layout: DeviceLayout | undefined, id: string) => layout?.find((p) => p.block === id)?.settings ?? {};

/** One device: the listed blocks shown in their zones, every other block hidden. Block options are kept. */
function applyZones(zones: PresetZones | undefined, blocks: BlockInfo[], device: Device, current?: DeviceLayout): DeviceLayout {
  const keep = (p: Placement): Placement => ({ ...p, settings: settingsIn(current, p.block) });
  if (!zones) return defaultDeviceLayout(blocks, device).map(keep);
  const seen = new Set<string>();
  const out: DeviceLayout = [];
  for (const zone of ZONES) {
    for (const id of zones[zone] ?? []) {
      const info = blocks.find((b) => b.id === id);
      // Unknown blocks (a module that is not installed) and zones the block refuses are skipped.
      if (!info || seen.has(id) || !info.zones.includes(zone)) continue;
      seen.add(id);
      out.push({ block: id, zone, hidden: false, settings: settingsIn(current, id) });
    }
  }
  for (const p of defaultDeviceLayout(blocks, device)) if (!seen.has(p.block)) out.push(keep({ ...p, hidden: true }));
  return out;
}

export function applyPreset(preset: LayoutPreset, blocks: BlockInfo[], current?: Layout): Layout {
  return {
    desktop: applyZones(preset.layout.desktop, blocks, 'desktop', current?.desktop),
    mobile: applyZones(preset.layout.mobile, blocks, 'mobile', current?.mobile),
  };
}

/** What is visible on a device, as preset zones. */
export function visibleZones(layout: DeviceLayout): PresetZones {
  const zones: PresetZones = {};
  for (const p of layout) if (!p.hidden) (zones[p.zone] ??= []).push(p.block);
  return zones;
}

const sameVisible = (a: DeviceLayout, b: DeviceLayout) =>
  ZONES.every((z) => (visibleZones(a)[z] ?? []).join() === (visibleZones(b)[z] ?? []).join());

/** The preset this layout (and style) matches, or null: «Custom». */
export function matchingPreset(layout: Layout, style: string | null, presets: LayoutPreset[], blocks: BlockInfo[]): LayoutPreset | null {
  return presets.find((p) => (!p.style || p.style === style)
    && DEVICES.every((d) => sameVisible(applyPreset(p, blocks)[d], layout[d]))) ?? null;
}

/** A user preset from the current layout and style. */
export function presetFromLayout(id: string, title: string, layout: Layout, style: string | null): LayoutPreset {
  return { id, title, description: '', own: true, ...(style ? { style } : {}),
    layout: { desktop: visibleZones(layout.desktop), mobile: visibleZones(layout.mobile) } };
}

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isZones = (v: unknown): v is PresetZones => isRecord(v)
  && Object.entries(v).every(([z, ids]) => (ZONES as readonly string[]).includes(z) && Array.isArray(ids) && ids.every((i) => typeof i === 'string'));

/** The user's saved presets; anything malformed is dropped. */
export function parseUserPresets(raw: string | null): LayoutPreset[] {
  let v: unknown = null;
  try { v = raw ? JSON.parse(raw) : null; } catch { v = null; }
  if (!Array.isArray(v)) return [];
  return v.filter((p): p is Record<string, unknown> => isRecord(p) && typeof p['id'] === 'string' && typeof p['title'] === 'string'
    && p['title'].trim() !== '' && isRecord(p['layout']) && DEVICES.every((d) => p['layout'] == null || (p['layout'] as Record<string, unknown>)[d] === undefined || isZones((p['layout'] as Record<string, unknown>)[d])))
    .map((p) => ({ id: p['id'] as string, title: (p['title'] as string).trim(), description: '', own: true,
      ...(typeof p['style'] === 'string' ? { style: p['style'] as string } : {}), layout: p['layout'] as LayoutPreset['layout'] }));
}

/** A new id for a user preset that does not clash with the existing ones. */
export function newPresetId(existing: LayoutPreset[]): string {
  let n = existing.length + 1;
  while (existing.some((p) => p.id === `own-${n}`)) n++;
  return `own-${n}`;
}
