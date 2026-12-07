/**
 * Browser side of the theme: applies it to the page (data-theme on <html>) and saves the choice.
 * The rules live in core/theme.ts.
 */
import { THEME_STORAGE_KEY, initialTheme, type Theme } from './core/theme.ts';

export function applyTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
}

/** The theme to start with: the saved one, or the system preference when nothing is saved. */
export function loadTheme(): Theme {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  return initialTheme(saved, prefersDark);
}

export function saveTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked or full: the theme still applies for this visit.
  }
  applyTheme(theme);
}
