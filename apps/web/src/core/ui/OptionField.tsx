/**
 * The control of one option, drawn from its schema: a switch, a list, a number or a text box. The quick-settings
 * panel (⚙) and the «Piece» block of Architecture both use it, so an option looks and behaves the same in both.
 */
import { useTranslation } from 'react-i18next';
import { Input, StyledSelect } from '../../components/shared';
import type { OptionSpec } from '../settingsSchema';

interface Props { spec: OptionSpec; id: string; value: unknown; onChange: (value: unknown) => void; disabled?: boolean }

export default function OptionField({ spec, id, value, onChange, disabled }: Props) {
  const { t } = useTranslation();
  if (spec.type === 'bool') {
    return <input id={id} type="checkbox" role="switch" checked={value === true} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />;
  }
  if (spec.type === 'select') {
    return (
      <StyledSelect value={String(value ?? spec.default ?? '')} onChange={onChange} disabled={disabled}
        options={(spec.choices ?? []).map((c) => ({ value: c.value, label: t(c.label) }))} />
    );
  }
  return (
    <Input id={id} type={spec.type === 'number' ? 'number' : 'text'} min={spec.min} max={spec.max} disabled={disabled}
      value={typeof value === 'number' && Number.isNaN(value) ? '' : String(value ?? '')}
      onChange={(e) => onChange(spec.type === 'number' ? (e.target.value === '' ? NaN : Number(e.target.value)) : e.target.value)} />
  );
}
