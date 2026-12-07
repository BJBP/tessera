/** Panel surface effect (solid / glass / curved glass) turned into inline styles. Pure: no React, no DOM. */
export type PanelEffect = 'solid' | 'glass' | 'curved';

/** Factory look: glass, 70 % transparency, 12 px blur. */
export const DEFAULT_EFFECT: PanelEffect = 'glass';
export const DEFAULT_ALPHA = 70;
export const DEFAULT_BLUR = 12;

const EFFECTS: PanelEffect[] = ['solid', 'glass', 'curved'];

/** The curved-glass lens is an SVG filter inside backdrop-filter: only Chromium draws it; others get plain glass. */
export function lensSupported(): boolean {
  return typeof navigator !== 'undefined'
    && !!(navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some(b => /Chrom/.test(b.brand));
}

export function panelEffect(settings: Record<string, unknown> | undefined): PanelEffect {
  const e = settings?.['effect'];
  return EFFECTS.includes(e as PanelEffect) ? (e as PanelEffect) : DEFAULT_EFFECT;
}

const clampNum = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(min, v))) : fallback;

export function glassStyle(settings: Record<string, unknown> | undefined, lensId?: string): { background?: string; backdropFilter?: string } {
  const effect = panelEffect(settings);
  if (effect === 'solid') return {};
  const alpha = clampNum(settings?.['alpha'], 0, 70, DEFAULT_ALPHA);
  const blur = clampNum(settings?.['blur'], 0, 30, DEFAULT_BLUR);
  const lens = effect === 'curved' && lensId ? `url(#${lensId}) ` : '';
  return {
    background: `color-mix(in srgb, var(--color-surface) ${100 - alpha}%, transparent)`,
    backdropFilter: `${lens}blur(${blur}px) saturate(1.4)`,
  };
}
