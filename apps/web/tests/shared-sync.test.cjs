// Organization copy of modules and options: the server wins on load, changes are sent, failures fall back to
// the local copy, and a non-admin never writes.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { sharedItems, changedItems } = require("../src/core/sharedState.ts");
const { startSharedSync } = require("../src/core/sharedSync.ts");

const tick = () => new Promise((r) => setTimeout(r, 0));

/** Minimal stand-in for the UI store: state, subscribe, and the shared actions. */
function fakeStore(initial) {
  let state;
  const listeners = new Set();
  const set = (patch) => { const prev = state; state = { ...state, ...patch }; for (const l of listeners) l(state, prev); };
  state = {
    moduleState: initial.moduleState, options: initial.options,
    orgMenu: initial.orgMenu ?? {}, pagesState: initial.pagesState ?? { created: [], removed: [] },
    shared: { status: "local", canEdit: true }, saveError: null,
    applyShared: (items, canEdit) => set({
      shared: { status: "synced", canEdit },
      ...(items.modules ? { moduleState: JSON.parse(items.modules) } : {}),
      ...(items.menu !== undefined ? { orgMenu: JSON.parse(items.menu) } : {}),
      ...(items.pages !== undefined ? { pagesState: JSON.parse(items.pages) } : {}),
      options: { ...state.options, ...Object.fromEntries(Object.entries(items)
        .filter(([k]) => k.startsWith("options:")).map(([k, v]) => [k.slice(8), JSON.parse(v)])) },
    }),
    setSharedStatus: (status) => set({ shared: { ...state.shared, status } }),
    setSaveError: (saveError) => set({ saveError }),
  };
  return { getState: () => state, subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); }, set };
}

test("sharedItems and changedItems", () => {
  const a = sharedItems({ notes: true }, { notes: { demo: false } });
  const b = sharedItems({ notes: true }, { notes: { demo: true } });
  assert.deepEqual(Object.keys(a), ["modules", "options:notes"]);
  assert.deepEqual(changedItems(a, b), { "options:notes": '{"demo":true}' });
});

test("the server value wins over the local copy on load", async () => {
  const store = fakeStore({ moduleState: { notes: false }, options: {} });
  const port = { load: async () => ({ items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true }), save: async () => 4 };
  const stop = startSharedSync(store, port);
  await tick();
  assert.deepEqual(store.getState().moduleState, { notes: true });
  assert.equal(store.getState().shared.status, "synced");
  stop();
});

test("a change is sent with the known revision", async () => {
  const store = fakeStore({ moduleState: { notes: true }, options: {} });
  const saved = [];
  const port = { load: async () => ({ items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true }),
    save: async (key, value, revision) => { saved.push([key, value, revision]); return revision + 1; } };
  const stop = startSharedSync(store, port);
  await tick();
  store.set({ moduleState: { notes: false } });
  await tick();
  assert.deepEqual(saved, [["modules", '{"notes":false}', 3]]);
  stop();
});

test("a change of the organization menu is sent as the menu key", async () => {
  const store = fakeStore({ moduleState: { notes: true }, options: {} });
  const saved = [];
  const port = { load: async () => ({ items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true }),
    save: async (key, value, revision) => { saved.push([key, value, revision]); return revision + 1; } };
  const stop = startSharedSync(store, port);
  await tick();
  store.set({ orgMenu: { "/home": true } });
  await tick();
  assert.deepEqual(saved, [["menu", JSON.stringify({ "/home": true }), 0]]);
  stop();
});

test("server down: the local copy stays and the status says offline", async () => {
  const store = fakeStore({ moduleState: { notes: true }, options: {} });
  const stop = startSharedSync(store, { load: async () => { throw new Error("down"); }, save: async () => 1 });
  await tick();
  assert.deepEqual(store.getState().moduleState, { notes: true });
  assert.equal(store.getState().shared.status, "offline");
  stop();
});

test("a 422 from the server is not offline: the switch goes back and the reason is kept", async () => {
  const store = fakeStore({ moduleState: { notes: true }, options: {} });
  const stop = startSharedSync(store, {
    load: async () => ({ items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true }),
    save: async () => { throw { status: 422, detail: { code: "MOD004", message: "requires «notes»" } }; },
  });
  await tick();
  store.set({ moduleState: { notes: false } });
  await tick();
  assert.equal(store.getState().shared.status, "synced");
  assert.deepEqual(store.getState().moduleState, { notes: true }); // the switch went back to the server's value
  assert.deepEqual(store.getState().saveError, { status: 422, detail: { code: "MOD004", message: "requires «notes»" } });
  stop();
});

test("a non-admin never writes to the server", async () => {
  const store = fakeStore({ moduleState: { notes: true }, options: {} });
  let writes = 0;
  const stop = startSharedSync(store, { load: async () => ({ items: {}, can_edit: false }), save: async () => { writes += 1; return 1; } });
  await tick();
  store.set({ moduleState: { notes: false } });
  await tick();
  assert.equal(writes, 0);
  assert.equal(store.getState().shared.canEdit, false);
  stop();
});

test("an emptied menu or pages key is sent empty, not dropped", () => {
  const before = sharedItems({}, {}, {}, { "/home": true }, { created: [], removed: ["home"] });
  const after = sharedItems({}, {}, {}, {}, { created: [], removed: [] });
  const changes = changedItems(before, after);
  assert.equal(changes.menu, "{}");
  assert.deepEqual(JSON.parse(changes.pages), { created: [], removed: [] });
  // Nothing was there before: nothing is sent.
  assert.deepEqual(changedItems(after, after), {});
});
