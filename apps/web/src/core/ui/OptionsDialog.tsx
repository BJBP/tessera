/**
 * Options window generated from a schema (module ⚙ in Settings › Modules, block ⚙ in the editor).
 * Receives the schema and the saved values; calls onSave with valid values only.
 */
import { Suspense, useState, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Input, Modal, ModalFooter, StyledSelect } from '../../components/shared';
import { cleanValues, defaultsOf, validate, type OptionSpec, type OptionValues } from '../settingsSchema';
import type { BlockSettings as ScreenSettings } from '../blockSettings';

interface Props {
  title: string;
  schema: OptionSpec[];
  values: OptionValues;
  onSave: (values: OptionValues) => void;
  onClose: () => void;
  /** A block's own options component (drawn above the schema fields). */
  Settings?: ComponentType<{ value: ScreenSettings; onChange: (patch: ScreenSettings) => void }>;
}

export default function OptionsDialog({ title, schema, values, onSave, onClose, Settings }: Props) {
  const { t } = useTranslation();
  // Keep keys the schema does not know (a `Settings` component's own, e.g. home/label); clean the schema's.
  const [draft, setDraft] = useState<OptionValues>(() => ({ ...values, ...cleanValues(schema, values) }));
  const shown = schema.filter((s) => !s.hidden);
  const errors = validate(schema, draft);
  const invalid = Object.keys(errors).length > 0;
  const put = (key: string, v: unknown) => setDraft((d) => ({ ...d, [key]: v }));
  // A `Settings` component reads/writes string settings; show it the draft as strings (it only reads its own keys).
  const stringDraft: ScreenSettings = Object.fromEntries(Object.entries(draft).map(([k, v]) => [k, v == null ? '' : String(v)]));

  return (
    <Modal open onClose={onClose} title={title} size="md">
      <div className="space-y-5 px-4 sm:px-6 py-4">
        {Settings && <Suspense fallback={null}><Settings value={stringDraft} onChange={(patch) => setDraft((d) => ({ ...d, ...patch }))} /></Suspense>}
        {shown.length === 0 && !Settings && <p className="text-sm text-muted-foreground">{t('block_ui.options.none')}</p>}
        {shown.map((s) => {
          const id = `opt-${s.key}`;
          const err = errors[s.key];
          const v = draft[s.key];
          return (
            <div key={s.key} className={s.type === 'bool' ? 'flex items-center justify-between gap-4' : 'space-y-1.5'}>
              <label htmlFor={id} className="block">
                <span className="text-sm text-foreground block">{t(s.label)}</span>
                {s.help && <span className="text-xs text-muted-foreground">{t(s.help)}</span>}
              </label>
              {s.type === 'bool' ? (
                <input id={id} type="checkbox" role="switch" checked={v === true} onChange={(e) => put(s.key, e.target.checked)} />
              ) : s.type === 'select' ? (
                <StyledSelect value={String(v)} onChange={(x) => put(s.key, x)}
                  options={(s.choices ?? []).map((c) => ({ value: c.value, label: t(c.label) }))} />
              ) : (
                <Input id={id} type={s.type === 'number' ? 'number' : 'text'} min={s.min} max={s.max} hasError={!!err}
                  value={typeof v === 'number' && Number.isNaN(v) ? '' : String(v ?? '')}
                  onChange={(e) => put(s.key, s.type === 'number' ? (e.target.value === '' ? NaN : Number(e.target.value)) : e.target.value)} />
              )}
              {err && <p role="alert" className="text-xs text-red-400">{t(`block_ui.options.error.${err}`, { min: s.min, max: s.max })}</p>}
            </div>
          );
        })}
      </div>
      <ModalFooter>
        <Button variant="ghost" onClick={() => setDraft((d) => ({ ...d, ...defaultsOf(shown) }))}>{t('block_ui.options.defaults')}</Button>
        <Button variant="secondary" onClick={onClose}>{t('common.cancel', 'Cancel')}</Button>
        <Button disabled={invalid} onClick={() => { onSave(draft); onClose(); }}>{t('common.save', 'Save')}</Button>
      </ModalFooter>
    </Modal>
  );
}
