/**
 * «+ Añadir bloque» list for one zone: search, and each block with its state (added, add, move here,
 * module off, license needed, does not fit). Adding shows the block at the end of the zone.
 */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../components/shared';
import { moveBlock, addCopy, copyActions, type ZoneId } from '../layout';
import type { ModuleStatus } from '../moduleRegistry';
import type { BlockSpec } from '../types';
import { isUsable, useUi } from './context';

interface Props { zone: ZoneId; statuses: Record<string, ModuleStatus>; onClose: () => void }

export default function AddBlockMenu({ zone, statuses, onClose }: Props) {
  const { t } = useTranslation();
  const blocks = useUi((s) => s.blocks);
  const blockModule = useUi((s) => s.blockModule);
  const draft = useUi((s) => s.editing && s.editing.draft[s.editing.device]);
  const updateDraft = useUi((s) => s.updateDraft);
  const device = useUi((s) => s.editing?.device);
  const [query, setQuery] = useState('');
  if (!draft) return null;

  const q = query.trim().toLowerCase();
  const list = blocks.filter((b) => !q || t(b.title).toLowerCase().includes(q));

  const stateOf = (b: BlockSpec) => {
    const { id, zones } = b;
    const status = statuses[blockModule[id]];
    if (status === 'locked') return 'locked';
    if (!isUsable(status)) return 'inactive';
    if (device === 'mobile' && b.desktopOnly) return 'desktop_only';
    if (!zones.includes(zone)) return 'no_fit';
    const p = draft.find((x) => x.block === id);
    if (p && !p.hidden) return p.zone === zone ? 'added' : 'move';
    return 'add';
  };

  return (
    // A modal, not a popover: zones with their own scroll (right panel) would clip a popover.
    <Modal open onClose={onClose} title={`${t('block_ui.edit.add')} · ${t(`block_ui.zone.${zone}`)}`} size="sm">
      <div className="space-y-2 p-4">
      <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('block_ui.edit.search')}
        aria-label={t('block_ui.edit.search')}
        className="w-full rounded-lg bg-[var(--color-surface)] border border-[var(--color-border)] px-2 py-1 text-sm" />
      <ul className="max-h-72 overflow-y-auto space-y-1">
        {list.map((b) => {
          const state = stateOf(b);
          const multiple = b.multiple && b.zones.includes(zone);
          const actions = multiple ? copyActions(draft, b, zone) : null;
          // Nothing visible: show the base here (moveBlock, as today). Something visible: add a copy, and
          // move the first one seen in another zone when there is one.
          const addCopyHere = multiple && actions?.add === 'copy';
          const moveFromOther = actions?.moveFrom;
          const showBase = multiple ? actions?.add === 'show' : state === 'add' || state === 'move';
          const actionable = addCopyHere || moveFromOther != null || showBase;
          const btn = 'shrink-0 text-xs px-2 py-0.5 rounded bg-[color-mix(in_srgb,var(--color-primary)_20%,transparent)] text-[var(--color-primary-light)]';
          return (
            <li key={b.id} className="flex items-center justify-between gap-2 px-1 py-1 text-sm">
              <span className="min-w-0">
                <span className="block truncate">{t(b.title)}</span>
                {b.description && <span className="block text-[11px] text-muted-foreground truncate">{t(b.description)}</span>}
              </span>
              {actionable ? (
                <div className="flex gap-1 shrink-0">
                  {addCopyHere && (
                    <button className={btn}
                      onClick={() => { updateDraft((l) => addCopy(l, blocks, b.id, zone)); onClose(); }}>
                      {t('block_ui.add_state.add_copy')}
                    </button>
                  )}
                  {moveFromOther && (
                    <button className={btn}
                      onClick={() => { updateDraft((l) => moveBlock(l, blocks, moveFromOther, zone)); onClose(); }}>
                      {t('block_ui.add_state.move')}
                    </button>
                  )}
                  {showBase && (
                    <button className={btn}
                      onClick={() => { updateDraft((l) => moveBlock(l, blocks, b.id, zone)); onClose(); }}>
                      {t(`block_ui.add_state.${state}`)}
                    </button>
                  )}
                </div>
              ) : (
                <span className="shrink-0 text-[11px] text-muted-foreground">{t(`block_ui.add_state.${state}`)}</span>
              )}
            </li>
          );
        })}
      </ul>
      {list.length === 0 && <p className="text-xs text-muted-foreground px-1">{t('block_ui.edit.no_results')}</p>}
      </div>
    </Modal>
  );
}
