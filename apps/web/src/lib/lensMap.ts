/**
 * Radial lens map for the «curved glass» effect: an RGBA image whose R and G
 * channels encode the horizontal and vertical bend at each pixel (128 = no bend).
 * Pure: no React, no DOM. LensFilter paints it onto a canvas and uses it as an
 * SVG displacement map; browsers without lens support fall back to plain glass.
 */

/** RGBA pixel data for a `w × h` radial lens. */
export function lensPixels(w: number, h: number): Uint8ClampedArray {
  const img = new Uint8ClampedArray(w * h * 4);
  const cx = w / 2;
  const cy = h / 2;
  const max = Math.sqrt(cx * cx + cy * cy);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const dx = (x - cx) / max;
      const dy = (y - cy) / max;
      const d = Math.sqrt(dx * dx + dy * dy);
      const bend = Math.min(1, d * 1.4);
      img[i] = 128 + Math.round(bend * 127 * dx);     // R: horizontal bend
      img[i + 1] = 128 + Math.round(bend * 127 * dy); // G: vertical bend
      img[i + 2] = 128;                                // B: unused
      img[i + 3] = 255;
    }
  }
  return img;
}
