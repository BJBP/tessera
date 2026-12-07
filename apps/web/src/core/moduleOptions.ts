/**
 * Reads a module's options (how it works) outside a block. Blocks get them through BlockProps.moduleOptions;
 * a fullscreen page has no block around it, so it reads them from the store with this selector. Pure: the
 * hook in ui/context.ts wraps it, and node --test can exercise the selector without a DOM.
 */
import type { OptionValues } from './settingsSchema.ts';

/** Stable empty object: the selector must not return a fresh {} on every read (zustand would re-render). */
export const EMPTY_OPTIONS: OptionValues = Object.freeze({});

/** Options of a module, or an empty object when the module has none. */
export function moduleOptionsOf(state: { options: Record<string, OptionValues> }, moduleId: string): OptionValues {
  return state.options[moduleId] ?? EMPTY_OPTIONS;
}
