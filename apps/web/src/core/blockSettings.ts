/**
 * Per-block settings (block screens). A block that declares `multiple` can be added several times; each copy
 * has its own small set of string options (its ⚙). Kept in its own file so both screenLayout.ts and
 * screenBackground.ts can use it without a runtime import cycle. Pure functions only, no React and no DOM,
 * for tests.
 */

/** Options of one block copy: a flat map of short string keys to short string values. */
export type BlockSettings = Record<string, string>;

const KEY_RE = /^[a-zA-Z0-9_-]{1,40}$/;
const MAX_KEYS = 20;
const MAX_VALUE = 200;

/**
 * Reads stored settings: a plain object with at most 20 keys, each key 1..40 chars of [a-zA-Z0-9_-] and each
 * value a string of at most 200 chars. Anything else is dropped; when nothing valid is left, returns undefined.
 */
export function parseBlockSettings(raw: unknown): BlockSettings | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: BlockSettings = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= MAX_KEYS) break;
    if (!KEY_RE.test(key)) continue;
    if (typeof value !== 'string' || value.length > MAX_VALUE) continue;
    out[key] = value;
    count += 1;
  }
  return count > 0 ? out : undefined;
}

/** Merges `patch` into `settings`: a value '' deletes that key. Returns undefined when no key is left. */
export function mergeBlockSettings(
  settings: BlockSettings | undefined,
  patch: BlockSettings,
): BlockSettings | undefined {
  const merged: BlockSettings = { ...(settings ?? {}) };
  for (const [key, value] of Object.entries(patch)) {
    if (value === '') delete merged[key];
    else merged[key] = value;
  }
  return Object.keys(merged).length > 0 ? merged : undefined;
}
