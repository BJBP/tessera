/** SVG filter that bends what lies behind a panel along its rim (the «curved glass» effect). Chromium applies it; others ignore it. */
import { useMemo } from 'react';
import { lensPixels } from '../lib/lensMap';

function lensUrl(w: number, h: number): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(w, h);
  img.data.set(lensPixels(w, h));
  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL('image/png');
}

export default function LensFilter({ id, width, height }: { id: string; width: number; height: number }) {
  const w = Math.round(width);
  const h = Math.round(height);
  const ok = Number.isFinite(w) && Number.isFinite(h) && w >= 1 && h >= 1;
  const url = useMemo(() => (ok ? lensUrl(w, h) : null), [ok, w, h]);
  if (!url) return null;
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <filter id={id} x="0" y="0" width={w} height={h} filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
        <feImage href={url} x="0" y="0" width={w} height={h} preserveAspectRatio="none" result="map" />
        <feDisplacementMap in="SourceGraphic" in2="map" scale={60} xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
