/**
 * Ports of the block UI: where the layout, the module on/off state and the module options are kept.
 * The browser implementation is storage/localUiStore.ts; the server one arrives later.
 */

export type UiStateKey = 'layout' | 'modules' | 'style' | 'presets' | 'screens' | 'menu' | 'pages' | `options:${string}`;

export interface UiStateStore {
  read(key: UiStateKey): string | null;
  write(key: UiStateKey, value: string): void;
}

/** What modules saved in the organization's meta table: rows per module, and deleting one module's rows. */
export interface ModuleDataPort {
  sizes(): Promise<Record<string, number>>;
  remove(id: string): Promise<unknown>;
}
