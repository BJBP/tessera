/** Bar shown while editing the interface: device being edited, presets, short help, Reset, Cancel and Save. */
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/shared';
import { DEVICES } from '../layout';
import { useUi } from './context';
import PresetPicker from './PresetPicker';

export default function EditorBar() {
  const { t } = useTranslation();
  const device = useUi((s) => s.editing?.device);
  const setEditDevice = useUi((s) => s.setEditDevice);
  const resetDraft = useUi((s) => s.resetDraft);
  const cancelEdit = useUi((s) => s.cancelEdit);
  const saveEdit = useUi((s) => s.saveEdit);
  if (!device) return null;

  return (
    <div role="region" aria-label={t('block_ui.edit.title')} data-ui-editor
      className="shrink-0 z-[400] flex flex-wrap items-center gap-2 px-3 py-2 border-b border-[var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_12%,var(--color-surface))]">
      <span className="text-sm font-semibold">✏ {t('block_ui.edit.title')}</span>
      <div className="flex rounded-lg border border-[var(--color-border)] overflow-hidden" role="group" aria-label={t('block_ui.edit.device')}>
        {DEVICES.map((d) => (
          <button key={d} aria-pressed={device === d} onClick={() => setEditDevice(d)}
            className={`px-2 py-0.5 text-xs ${device === d ? 'bg-[var(--color-primary)] text-primary-foreground' : 'text-muted-foreground'}`}>
            {d === 'desktop' ? '🖥' : '📱'} {t(`block_ui.edit.${d}`)}
          </button>
        ))}
      </div>
      <PresetPicker />
      <span className="hidden xl:inline text-xs text-muted-foreground">{t('block_ui.edit.help')}</span>
      <div className="ml-auto flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" onClick={resetDraft}>↺ {t('block_ui.edit.reset')}</Button>
        <Button size="sm" variant="secondary" onClick={cancelEdit}>{t('common.cancel')}</Button>
        <Button size="sm" onClick={saveEdit}>✓ {t('common.save')}</Button>
      </div>
    </div>
  );
}
