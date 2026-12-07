/**
 * Light or dark theme (pure): the theme shown at start and what the toggle switches to.
 * The choice is kept in localStorage under THEME_STORAGE_KEY. Without a saved choice the
 * system preference decides the first time.
 */

export const THEME_STORAGE_KEY = 'tessera:theme';

export type Theme = 'light' | 'dark';

/** The saved theme, or null when nothing valid is saved. */
export function parseTheme(raw: string | null): Theme | null {
  return raw === 'light' || raw === 'dark' ? raw : null;
}

/** The saved choice first; without one, the system preference (dark only when the system asks for dark). */
export function initialTheme(saved: string | null, prefersDark: boolean): Theme {
  return parseTheme(saved) ?? (prefersDark ? 'dark' : 'light');
}

/** The other theme. */
export function otherTheme(theme: Theme): Theme {
  return theme === 'dark' ? 'light' : 'dark';
}
