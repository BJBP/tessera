/**
 * Module kind (pure): grouping the Settings › Modules list by what each module contributes, instead of the
 * manifest's `category`. No React, no DOM, imports with the .ts extension so Node can require it in tests (like
 * blockCatalog.ts). The kind comes out of the manifest alone: there is no new field to keep.
 */

/** The minimum a module needs to be grouped. */
export interface ModuleKindInput {
  category: 'interface' | 'operation';
  screenBlocks?: unknown[];
  screens?: unknown[];
  pages?: unknown[];
  blocks?: unknown[];
}

/** The four sections of the list, in order: blocks, both, fixed, interface. */
export const MODULE_KINDS = ['blocks', 'both', 'fixed', 'interface'] as const;
export type ModuleKind = (typeof MODULE_KINDS)[number];

/** A non-empty list counts; an empty array (`[]`) does not. */
const has = (list: unknown[] | undefined): boolean => Array.isArray(list) && list.length > 0;

/**
 * What a module contributes:
 * - `interface` — look and frame (category `interface`), even if it also brings blocks;
 * - `blocks` — pieces to build screens (it declares `screenBlocks` or block screens `screens`);
 * - `both` — blocks plus its own ready-made parts (`pages` or fixed `blocks`);
 * - `fixed` — ready-made features and screens (an operation module without blocks).
 */
export function moduleKind(m: ModuleKindInput): ModuleKind {
  if (m.category === 'interface') return 'interface';
  if (!has(m.screenBlocks) && !has(m.screens)) return 'fixed';
  return has(m.pages) || has(m.blocks) ? 'both' : 'blocks';
}
