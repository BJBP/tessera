/**
 * Option schemas (domain, pure): a module or block declares its options once; defaults, validation and the
 * cleaning of stored values come from that list. Receives a schema and values; returns values or error codes.
 */

export type OptionType = 'text' | 'number' | 'bool' | 'select';
export interface OptionChoice { value: string; label: string }
export interface OptionSpec {
  key: string;
  type: OptionType;
  /** i18n keys for the label and the short explanation beside it. */
  label: string;
  help?: string;
  default?: string | number | boolean;
  required?: boolean;
  min?: number;
  max?: number;
  choices?: OptionChoice[];
  /** Show this option in the Assistant screen's quick-settings panel (⚙). Order is kept as declared. */
  quick?: boolean;
  /** Stored like any option but not listed in the options window (state a screen keeps for itself). */
  hidden?: boolean;
}
export type OptionValues = Record<string, unknown>;
export type OptionError = 'required' | 'not_number' | 'below_min' | 'above_max' | 'not_choice' | 'wrong_type';

const fallbackOf = (spec: OptionSpec): unknown =>
  spec.default ?? (spec.type === 'bool' ? false : spec.type === 'number' ? spec.min ?? 0
    : spec.type === 'select' ? spec.choices?.[0]?.value ?? '' : '');

export function defaultsOf(schema: OptionSpec[]): OptionValues {
  return Object.fromEntries(schema.map((s) => [s.key, fallbackOf(s)]));
}

/** Why a value is not valid for its option, or null when it is. */
export function errorOf(spec: OptionSpec, value: unknown): OptionError | null {
  switch (spec.type) {
    case 'bool':
      return typeof value === 'boolean' ? null : 'wrong_type';
    case 'number': {
      if (typeof value !== 'number' || !Number.isFinite(value)) return 'not_number';
      if (spec.min != null && value < spec.min) return 'below_min';
      if (spec.max != null && value > spec.max) return 'above_max';
      return null;
    }
    case 'select':
      return spec.choices?.some((c) => c.value === value) ? null : 'not_choice';
    case 'text':
      if (typeof value !== 'string') return 'wrong_type';
      return spec.required && !value.trim() ? 'required' : null;
  }
}

export function validate(schema: OptionSpec[], values: OptionValues): Record<string, OptionError> {
  const errors: Record<string, OptionError> = {};
  for (const s of schema) {
    const e = errorOf(s, values[s.key]);
    if (e) errors[s.key] = e;
  }
  return errors;
}

/** Stored values kept when valid; missing or invalid ones go back to their default. Unknown keys are dropped. */
export function cleanValues(schema: OptionSpec[], raw: unknown): OptionValues {
  const v = raw && typeof raw === 'object' ? raw as OptionValues : {};
  return Object.fromEntries(schema.map((s) => [s.key, errorOf(s, v[s.key]) ? fallbackOf(s) : v[s.key]]));
}
