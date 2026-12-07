/**
 * Block catalog (pure): searching and grouping the blocks the «+ Add block» picker offers. No React, no DOM,
 * imports with the .ts extension so Node can require it in tests. A block is described by its label, description,
 * keywords, group and whether it is one of the user's own («My blocks»).
 */

/** The minimum a block needs to be searched and grouped. */
export interface CatalogBlock {
  label: string;
  description?: string;
  keywords?: string;
  group: string;
  mine?: boolean;
}

/** Lowercase and without accents, so «cafe» finds «Café». */
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Blocks matching every word of `text` (in label, description, keywords or group); empty text returns all. */
export function searchBlocks<T extends CatalogBlock>(blocks: T[], text: string): T[] {
  const words = normalize(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return blocks;
  return blocks.filter((b) => {
    const haystack = normalize([b.label, b.description ?? '', b.keywords ?? '', b.group].join(' '));
    return words.every((w) => haystack.includes(w));
  });
}

/** Blocks grouped by `group`, in order of appearance; the user's own blocks («My blocks») go last. */
export function groupBlocks<T extends CatalogBlock>(blocks: T[]): { group: string; blocks: T[] }[] {
  const order: string[] = [];
  const byGroup = new Map<string, T[]>();
  for (const b of blocks) {
    if (b.mine) continue;
    if (!byGroup.has(b.group)) { byGroup.set(b.group, []); order.push(b.group); }
    byGroup.get(b.group)!.push(b);
  }
  const own = blocks.filter((b) => b.mine);
  if (own.length > 0) {
    const group = own[0].group;
    order.push(group);
    byGroup.set(group, [...(byGroup.get(group) ?? []), ...own]);
  }
  return order.map((group) => ({ group, blocks: byGroup.get(group)! }));
}
