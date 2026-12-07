/**
 * One layout zone (top bar, left bar, right panel, or over the page while editing). Shows its visible blocks; while editing, each block gets
 * ⠿ ↑ ↓ ⚙ ✕, the zone accepts drops, and «+ Añadir» opens the block list. An empty zone shows nothing outside edit.
 */
import { useState, type DragEvent, type ComponentType as ReactComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { PAGE_ZONES, moveBlock, setBlockSettings, setHidden, shiftBlock, removeCopy, copyName, type Device, type Placement, type ZoneId } from '../layout';
import { baseOf } from '../screenLayout';
import type { ModuleStatus } from '../moduleRegistry';
import { cleanValues } from '../settingsSchema';
import type { BlockProps, BlockSpec, PageSlots } from '../types';
import type { BlockSettings } from '../blockSettings';
import { isUsable, useUi } from './context';
import AddBlockMenu from './AddBlockMenu';
import OptionsDialog from './OptionsDialog';

const ZONE_CLASS: Record<ZoneId, string> = {
  top: 'min-h-12 flex flex-wrap items-center gap-3 px-2 sm:px-5 py-2 relative z-50 shrink-0 border-b border-[var(--color-border)] bg-[color-mix(in_srgb,var(--color-surface)_70%,transparent)] backdrop-blur-2xl',
  left: 'flex flex-col shrink-0 h-full min-h-0 relative z-[150]',
  right: 'shrink-0 p-2 flex flex-col gap-2 overflow-y-auto relative border-[var(--color-border)]',
  // The phone's tab bar: under the page, clear of the system's bottom edge.
  bottom: 'shrink-0 flex items-stretch gap-1 relative z-[150] border-t border-[var(--color-border)] bg-[var(--color-surface)] pb-[env(safe-area-inset-bottom,0px)]',
  // Only drawn in the editor, as a drop target over the page: the page draws the real block.
  pageLeft: 'w-64 min-h-16 p-2 flex flex-col gap-2 rounded-xl bg-[var(--color-surface)] shadow-xl',
  pageRight: 'w-64 min-h-16 p-2 flex flex-col gap-2 rounded-xl bg-[var(--color-surface)] shadow-xl',
};
const RIGHT_SIDE = 'w-64 border-l';
const RIGHT_BELOW = 'w-full max-h-[40%] border-t';

interface Props {
  zone: ZoneId;
  placements: Placement[];
  statuses: Record<string, ModuleStatus>;
  page: PageSlots;
  dragging: string | null;
  onDrag: (id: string | null) => void;
  /** Layout being shown. Mobile: the right panel sits under the page, and desktop-only blocks are left out. */
  device: Device;
}

export default function Zone({ zone, placements, statuses, page, dragging, onDrag, device }: Props) {
  const stacked = device === 'mobile';
  const pageZone = PAGE_ZONES.includes(zone);
  const { t } = useTranslation();
  const blocks = useUi((s) => s.blocks);
  const blockModule = useUi((s) => s.blockModule);
  const options = useUi((s) => s.options);
  const editing = useUi((s) => !!s.editing);
  const updateDraft = useUi((s) => s.updateDraft);
  const [adding, setAdding] = useState(false);
  const [configuring, setConfiguring] = useState<{ spec: BlockSpec; id: string } | null>(null);
  const specOf = (id: string) => blocks.find((b) => b.id === baseOf(id));
  const moduleOf = (spec: BlockSpec) => blockModule[spec.id];
  // A page block the current page does not supply is never drawn; its saved placement is kept untouched.
  const absentHere = (s: BlockSpec) => !!s.fromPage && page.blocks?.[s.id] == null;
  const shown = placements.filter((p) => {
    const s = specOf(p.block);
    return s && isUsable(statuses[moduleOf(s)]) && !absentHere(s) && !(stacked && s.desktopOnly);
  });
  const wrap = (spec: BlockSpec) => zone === 'left' ? 'flex-1 min-h-0 flex' : zone === 'bottom' ? 'flex-1 min-w-0 flex'
    : `min-w-0 ${zone === 'top' && spec.push ? 'ml-auto max-w-full' : ''}`;
  if (!editing && (shown.length === 0 || pageZone)) return null;

  const accepts = !dragging || !!specOf(dragging)?.zones.includes(zone);
  const drop = (e: DragEvent, beforeId?: string) => {
    e.preventDefault(); e.stopPropagation();
    const id = e.dataTransfer.getData('text/plain');
    if (id) updateDraft((l) => moveBlock(l, blocks, id, zone, beforeId));
    onDrag(null);
  };
  const vertical = zone !== 'top' && zone !== 'bottom';
  const Tag = zone === 'top' ? 'header' : zone === 'right' ? 'aside' : 'div';

  return (
    <Tag
      data-app-topbar={zone === 'top' || undefined}
      data-compact-dashboard={(zone === 'top' && page.wideActions) || undefined}
      data-block-zone={zone}
      className={`${ZONE_CLASS[zone]} ${zone === 'right' ? (stacked ? RIGHT_BELOW : RIGHT_SIDE) : ''} ${editing ? `outline-dashed outline-1 -outline-offset-2 outline-[var(--color-primary)] ${zone === 'left' ? 'min-w-[96px] p-1 gap-1' : ''}` : ''} ${accepts ? '' : 'opacity-40'}`}
      onDragOver={editing && accepts ? (e) => e.preventDefault() : undefined}
      onDrop={editing && accepts ? (e) => drop(e) : undefined}
    >
      {pageZone && <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{t(`block_ui.zone.${zone}`)}</span>}
      {shown.map((p) => {
        const spec = specOf(p.block)!;
  const SpecComponent = spec.Component as unknown as ReactComponentType<BlockProps>;
        const body = pageZone
          ? <span className="text-[11px] text-muted-foreground px-1">{t(spec.description ?? spec.title)}</span>
          : <SpecComponent settings={cleanValues(spec.settings ?? [], p.settings)}
            moduleOptions={options[moduleOf(spec)] ?? {}} page={page} vertical={vertical} zone={zone} />;
        if (!editing) return <div key={p.block} data-block={p.block} className={wrap(spec)}>{body}</div>;
        const title = copyName(t(spec.title), p.block);
        const copy = p.block !== spec.id;
        const btn = 'w-5 h-5 grid place-items-center rounded hover:bg-[var(--surface-4)] text-muted-foreground hover:text-foreground';
        return (
          <div key={p.block} data-block={p.block} draggable
            onDragStart={(e) => { e.dataTransfer.setData('text/plain', p.block); onDrag(p.block); }}
            onDragEnd={() => onDrag(null)} onDrop={accepts ? (e) => drop(e, p.block) : undefined}
            className={`${wrap(spec)} flex flex-col gap-0.5 rounded border border-dashed border-[var(--color-border)] p-0.5 bg-[var(--color-surface)]/60`}>
            <div className="flex flex-wrap items-center gap-0.5 text-[11px] select-none" role="toolbar" aria-label={title}>
              <span className="cursor-grab px-0.5 text-muted-foreground" title={t('block_ui.edit.drag')} aria-hidden>⠿</span>
              <span className="truncate max-w-[9rem] text-foreground/80">{title}</span>
              <button className={btn} aria-label={t('block_ui.edit.before', { name: title })} onClick={() => updateDraft((l) => shiftBlock(l, blocks, p.block, -1))}>{vertical ? '↑' : '←'}</button>
              <button className={btn} aria-label={t('block_ui.edit.after', { name: title })} onClick={() => updateDraft((l) => shiftBlock(l, blocks, p.block, 1))}>{vertical ? '↓' : '→'}</button>
              {!!spec.settings?.length && <button className={btn} aria-label={t('block_ui.edit.options', { name: title })} onClick={() => setConfiguring({ spec, id: p.block })}>⚙</button>}
              <button className={btn} aria-label={t(copy ? 'block_ui.remove_copy' : 'block_ui.edit.hide', { name: title })}
                onClick={() => updateDraft((l) => copy ? removeCopy(l, p.block) : setHidden(l, p.block, true))}>✕</button>
            </div>
            {/* While editing, the block is a preview: its own links and buttons do not react. */}
            <div className={`pointer-events-none ${zone === 'left' ? 'flex-1 min-h-0 flex' : zone === 'bottom' ? 'flex' : ''}`}>{body}</div>
          </div>
        );
      })}
      {editing && shown.length === 0 && <span className="text-xs text-muted-foreground px-1">{t('block_ui.edit.empty_zone')}</span>}
      {editing && <button className="text-xs px-2 py-1 rounded border border-dashed border-[var(--color-border)] text-muted-foreground hover:text-foreground"
        onClick={() => setAdding((v) => !v)} aria-expanded={adding}>+ {t('block_ui.edit.add')}</button>}
      {adding && <AddBlockMenu zone={zone} statuses={statuses} onClose={() => setAdding(false)} />}
      {configuring && (
        <OptionsDialog title={copyName(t(configuring.spec.title), configuring.id)} schema={configuring.spec.settings ?? []}
          Settings={configuring.spec.Settings as unknown as ReactComponentType<{ value: BlockSettings; onChange: (patch: BlockSettings) => void }>}
          values={placements.find((p) => p.block === configuring.id)?.settings ?? {}}
          onSave={(v) => updateDraft((l) => setBlockSettings(l, configuring.id, v))} onClose={() => setConfiguring(null)} />
      )}
    </Tag>
  );
}
