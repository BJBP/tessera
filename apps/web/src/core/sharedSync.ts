/**
 * Keeps the organization's copy of modules and options in step with the UI store: loads it once (server wins),
 * then sends each change. A failure leaves the local copy in use and marks the status «offline».
 * Receives the store and a server port; returns a function that stops the sync.
 */
import { changedItems, sharedItems, type SharedItems } from './sharedState.ts';

/** The slice of the UI store that sync touches. The real store (zustand) arrives later; this stays pure and
 *  loadable by node --test. */
export interface UiStoreState {
  moduleState: Record<string, boolean>;
  options: Record<string, Record<string, unknown>>;
  screens: Record<string, string>;
  orgMenu: Record<string, boolean>;
  pagesState: { created: Array<{ id: string; title: string; icon: string }>; removed: string[] };
  shared: { status: string; canEdit: boolean };
  saveError: { status: number; detail?: { code?: string; message?: string } } | null;
  applyShared(items: Record<string, string>, canEdit: boolean): void;
  setSharedStatus(status: string): void;
  setSaveError(error: { status: number; detail?: { code?: string; message?: string } } | null): void;
}

export interface UiStore {
  getState(): UiStoreState;
  subscribe(listener: (state: UiStoreState, prev: UiStoreState) => void): () => void;
}

export interface SharedStatePort {
  load(): Promise<{ items: Record<string, { value: string; revision: number }>; can_edit: boolean }>;
  /** Saves one key; resolves with the new revision. Rejects with `{ status: 409 }` when another device changed it,
   *  or with `{ status: 422, detail: { code, message } }` when the server refuses the value (e.g. MOD0xx). */
  save(key: string, value: string, revision: number): Promise<number>;
}

/** A save the server refused (e.g. an invalid module state): the caller puts the switch back and shows the reason. */
export interface SharedSaveError { status: number; detail?: { code?: string; message?: string } }

const current = (store: UiStore): SharedItems => {
  const s = store.getState();
  return sharedItems(s.moduleState, s.options, s.screens, s.orgMenu, s.pagesState);
};

export function startSharedSync(store: UiStore, port: SharedStatePort): () => void {
  const revisions: Record<string, number> = {};
  let snapshot = current(store);
  let stopped = false;
  let applying = false;

  const load = async () => {
    const { items, can_edit: canEdit } = await port.load();
    if (stopped) return;
    for (const [key, item] of Object.entries(items)) revisions[key] = item.revision;
    applying = true;
    store.getState().applyShared(Object.fromEntries(Object.entries(items).map(([k, i]) => [k, i.value])), canEdit);
    applying = false;
    snapshot = current(store);
  };

  const save = async (changes: SharedItems) => {
    for (const [key, value] of Object.entries(changes)) {
      try {
        revisions[key] = await port.save(key, value, revisions[key] ?? 0);
      } catch (error) {
        const e = error as SharedSaveError;
        if (e?.status === 409) { await load().catch(() => undefined); return; }
        if (e?.status === 422) {
          // Refused value, not a broken connection: keep the reason and reload the server's state (switch goes back).
          store.getState().setSaveError({ status: 422, detail: e.detail });
          await load().catch(() => store.getState().setSharedStatus('offline'));
          return;
        }
        store.getState().setSharedStatus('offline');
        return;
      }
    }
    if (store.getState().saveError) store.getState().setSaveError(null); // saved: an old refusal no longer applies
  };

  const unsubscribe = store.subscribe((state, prev) => {
    if (applying || stopped) return;
    if (state.moduleState === prev.moduleState && state.options === prev.options && state.screens === prev.screens
      && state.orgMenu === prev.orgMenu && state.pagesState === prev.pagesState) return;
    const next = current(store);
    const changes = changedItems(snapshot, next);
    snapshot = next;
    if (Object.keys(changes).length && state.shared.canEdit && state.shared.status === 'synced') void save(changes);
  });

  load().catch(() => { if (!stopped) store.getState().setSharedStatus('offline'); });
  return () => { stopped = true; unsubscribe(); };
}
