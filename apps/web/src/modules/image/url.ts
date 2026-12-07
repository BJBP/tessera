/**
 * Background image address (pure). Accepted: a path on this server (`/…`) or an https address. Anything else,
 * including a blank value, falls back to the sample background so a bad option never shows a broken picture.
 */

export const SAMPLE_BACKGROUND = '/sample-background.svg';

export function safeImageUrl(raw: unknown): string {
  if (typeof raw !== 'string') return SAMPLE_BACKGROUND;
  const url = raw.trim();
  if (url.startsWith('/') && !url.startsWith('//') && !url.startsWith('/\\')) return url;
  if (/^https:\/\/\S+$/i.test(url)) return url;
  return SAMPLE_BACKGROUND;
}
