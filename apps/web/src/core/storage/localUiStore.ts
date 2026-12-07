/** Block UI state in this browser's localStorage. Without storage nothing persists, but nothing breaks. */
import type { UiStateStore } from '../ports.ts';

const PREFIX = 'tessera:ui:';

export const localUiStore: UiStateStore = {
  read(key) {
    try { return localStorage.getItem(PREFIX + key); } catch { return null; }
  },
  write(key, value) {
    try { localStorage.setItem(PREFIX + key, value); } catch { /* storage unavailable: not saved */ }
  },
};
