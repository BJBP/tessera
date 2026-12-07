/**
 * The declarative options of a block (⚙): draws one OptionField per option, reading and writing the copy's string
 * settings (BlockSettings keeps bools as 'true'/'false' and numbers as text). Used by BlockScreen and
 * BackgroundSettings when a block declares `options` instead of its own `Settings`.
 */
import { useTranslation } from 'react-i18next';
import OptionField from './OptionField';
import type { OptionSpec } from '../settingsSchema';
import type { BlockSettings } from '../screenLayout';

interface Props {
  options: OptionSpec[];
  value: BlockSettings;
  onChange: (patch: BlockSettings) => void;
}

/** Reads a stored string as the value OptionField expects for its option type. */
function readValue(spec: OptionSpec, raw: string | undefined): unknown {
  if (spec.type === 'bool') return raw === 'true';
  if (spec.type === 'number') return raw === undefined || raw === '' ? spec.min ?? 0 : Number(raw);
  return raw ?? spec.default ?? '';
}

/** Stores a value from OptionField as the string BlockSettings keeps. */
function writeValue(spec: OptionSpec, value: unknown): string {
  if (spec.type === 'bool') return value === true ? 'true' : 'false';
  if (spec.type === 'number') return typeof value === 'number' && !Number.isNaN(value) ? String(value) : '';
  return value == null ? '' : String(value);
}

export default function BlockOptions({ options, value, onChange }: Props) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-2">
      {options.map((spec) => (
        <div key={spec.key} className="grid gap-1">
          <label htmlFor={`block-opt-${spec.key}`} className="text-sm text-muted-foreground">{t(spec.label)}</label>
          {spec.help && <span className="text-xs text-muted-foreground">{t(spec.help)}</span>}
          <OptionField id={`block-opt-${spec.key}`} spec={spec} value={readValue(spec, value[spec.key])}
            onChange={(v) => onChange({ [spec.key]: writeValue(spec, v) })} />
        </div>
      ))}
    </div>
  );
}
