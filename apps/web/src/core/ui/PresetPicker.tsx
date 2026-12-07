/** Preset selector in the editor bar: the modules' presets and the user's own; choosing one changes the draft
 *  (Cancel undoes it). Shows «Custom» when the draft matches none. «Save as…» keeps the draft as a preset. */
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { matchingPreset, type LayoutPreset } from '../presets';
import { useUi } from './context';

const FIELD = 'h-7 rounded border border-[var(--color-border)] bg-[var(--color-surface)] text-xs px-2';
const LINK = 'text-xs px-2 py-0.5 rounded hover:bg-[var(--surface-3)] text-muted-foreground hover:text-foreground disabled:opacity-40';

export default function PresetPicker() {
  const { t } = useTranslation();
  const presets = useUi((s) => s.presets);
  const userPresets = useUi((s) => s.userPresets);
  const draft = useUi((s) => s.editing?.draft);
  const style = useUi((s) => s.editing?.style ?? s.style);
  const blocks = useUi((s) => s.blocks);
  const apply = useUi((s) => s.applyPresetToDraft);
  const save = useUi((s) => s.savePreset);
  const remove = useUi((s) => s.deletePreset);
  const [name, setName] = useState<string | null>(null);
  if (!draft) return null;
  const match = matchingPreset(draft, style, [...presets, ...userPresets], blocks);
  const label = (p: LayoutPreset) => (p.own ? p.title : t(p.title));
  const option = (p: LayoutPreset) => <option key={p.id} value={p.id} title={p.own ? undefined : t(p.description)}>{label(p)}</option>;

  return (
    <div className="flex items-center gap-1" data-preset-picker>
      <select aria-label={t('block_ui.preset.label')} className={FIELD} value={match?.id ?? ''} onChange={(e) => apply(e.target.value)}>
        {!match && <option value="" disabled>{t('block_ui.preset.custom')}</option>}
        <optgroup label={t('block_ui.preset.builtin')}>{presets.map(option)}</optgroup>
        {userPresets.length > 0 && <optgroup label={t('block_ui.preset.mine')}>{userPresets.map(option)}</optgroup>}
      </select>
      {match?.own && (
        <button type="button" className={LINK} aria-label={t('block_ui.preset.delete', { name: match.title })} onClick={() => remove(match.id)}>🗑</button>
      )}
      {name === null ? (
        <button type="button" className={LINK} onClick={() => setName('')}>{t('block_ui.preset.save_as')}</button>
      ) : (
        <form className="flex items-center gap-1" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { save(name); setName(null); } }}>
          <input autoFocus aria-label={t('block_ui.preset.name')} placeholder={t('block_ui.preset.name')} maxLength={40}
            className={FIELD} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') setName(null); }} />
          <button type="submit" className={LINK} disabled={!name.trim()} aria-label={t('common.save')}>✓</button>
          <button type="button" className={LINK} aria-label={t('common.cancel')} onClick={() => setName(null)}>✕</button>
        </form>
      )}
    </div>
  );
}
