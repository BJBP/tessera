// Copies of a `multiple` block (e.g. notes.list): the layout accepts `base~n` ids, adds and removes copies,
// and names them. Pure functions from core/layout.ts, required directly (no DOM, no network).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const L = require("../src/core/layout.ts");
const S = require("../src/core/screenLayout.ts");

// A plain block (like hello.text) and a `multiple` one (like notes.list).
const blocks = [
  { id: "hello.text", zones: ["pageLeft", "pageRight"], defaultZone: "pageLeft" },
  { id: "notes.list", zones: ["pageLeft", "pageRight"], defaultZone: "pageRight", multiple: true },
];
const ids = (l, zone) => L.zoneBlocks(l, zone, true).map((p) => p.block);
const withBase = () => [{ block: "notes.list", zone: "pageRight", hidden: false, settings: {} }];

test("normalize keeps valid copies of a multiple block, with their own zone and settings", () => {
  const raw = [
    { block: "notes.list", zone: "pageRight", settings: { look: "beside" } },
    { block: "notes.list~2", zone: "pageLeft", settings: { effect: "glass" } },
    { block: "notes.list~3", zone: "pageRight" },
  ];
  const d = L.normalizeDeviceLayout(raw, blocks).filter((p) => p.block !== "hello.text");
  assert.deepEqual(d.map((p) => p.block), ["notes.list", "notes.list~2", "notes.list~3"]);
  assert.equal(d[1].zone, "pageLeft");
  assert.deepEqual(d[1].settings, { effect: "glass" });
  assert.deepEqual(d[2].settings, {});
});

test("normalize drops a copy of a non-multiple block and of an unknown block", () => {
  const raw = [
    { block: "hello.text~2", zone: "pageLeft" },
    { block: "ghost~2", zone: "pageLeft" },
    { block: "notes.list~2", zone: "pageLeft" },
  ];
  const d = L.normalizeDeviceLayout(raw, blocks);
  // Stored order first (the valid copy), then the missing base blocks appended.
  assert.deepEqual(d.map((p) => p.block), ["notes.list~2", "hello.text", "notes.list"]);
});

test("normalize keeps the first of repeated copy ids", () => {
  const raw = [
    { block: "notes.list~2", zone: "pageLeft", settings: { a: 1 } },
    { block: "notes.list~2", zone: "pageRight", settings: { a: 2 } },
  ];
  const d = L.normalizeDeviceLayout(raw, blocks).filter((p) => p.block === "notes.list~2");
  assert.equal(d.length, 1);
  assert.equal(d[0].zone, "pageLeft");
  assert.deepEqual(d[0].settings, { a: 1 });
});

test("normalize falls back to the base default zone when a copy has an invalid zone", () => {
  const d = L.normalizeDeviceLayout([{ block: "notes.list~2", zone: "top" }], blocks);
  const copy = d.find((p) => p.block === "notes.list~2");
  assert.equal(copy.zone, "pageRight");
});

test("copies are not added on their own: only the base appears by default", () => {
  const d = L.normalizeDeviceLayout([], blocks);
  assert.deepEqual(d.map((p) => p.block), ["hello.text", "notes.list"]);
});

test("addCopy appends base~2 then base~3, and reuses base~2 after removing it", () => {
  let l = withBase();
  l = L.addCopy(l, blocks, "notes.list", "pageLeft");
  assert.deepEqual(ids(l, "pageLeft"), ["notes.list~2"]);
  assert.equal(l.find((p) => p.block === "notes.list~2").hidden, false);
  assert.deepEqual(l.find((p) => p.block === "notes.list~2").settings, {});
  l = L.addCopy(l, blocks, "notes.list", "pageRight");
  assert.equal(l.find((p) => p.block === "notes.list~3").zone, "pageRight");
  l = L.removeCopy(l, "notes.list~2");
  l = L.addCopy(l, blocks, "notes.list", "pageLeft");
  assert.deepEqual(ids(l, "pageLeft").filter((id) => id.startsWith("notes.list~")), ["notes.list~2"]);
});

test("addCopy does nothing for a non-multiple block or an invalid zone", () => {
  const l = withBase();
  assert.equal(L.addCopy(l, blocks, "hello.text", "pageLeft"), l);
  assert.equal(L.addCopy(l, blocks, "notes.list", "top"), l);
  assert.equal(L.addCopy(l, blocks, "ghost", "pageLeft"), l);
});

test("removeCopy removes a copy but never the base, and leaves no trace", () => {
  let l = L.addCopy(withBase(), blocks, "notes.list", "pageLeft");
  assert.equal(L.removeCopy(l, "notes.list"), l, "the base is kept");
  const after = L.removeCopy(l, "notes.list~2");
  assert.deepEqual(after.map((p) => p.block), ["notes.list"]);
});

test("moveBlock works with a copy id (its own zone, distinct from the base)", () => {
  let l = L.addCopy(withBase(), blocks, "notes.list", "pageLeft");
  l = L.moveBlock(l, blocks, "notes.list~2", "pageRight", "notes.list");
  // The copy is inserted before the base; the base keeps its place at the end.
  assert.deepEqual(ids(l, "pageRight"), ["notes.list~2", "notes.list"]);
  assert.deepEqual(ids(l, "pageLeft"), []);
});

test("copyName numbers copies and leaves the base plain", () => {
  assert.equal(L.copyName("Notes", "notes.list"), "Notes");
  assert.equal(L.copyName("Notes", "notes.list~2"), "Notes 2");
  assert.equal(L.copyName("Notes", "notes.list~10"), "Notes 10");
});

test("copyActions: nothing visible anywhere → show the base here", () => {
  assert.deepEqual(L.copyActions([], blocks[1], "pageRight"), { add: "show", moveFrom: null });
  // A hidden base does not count as visible either.
  const hidden = [{ block: "notes.list", zone: "pageRight", hidden: true, settings: {} }];
  assert.deepEqual(L.copyActions(hidden, blocks[1], "pageRight"), { add: "show", moveFrom: null });
});

test("copyActions: visible here → add a copy, no one to move", () => {
  const l = withBase(); // base visible in pageRight
  assert.deepEqual(L.copyActions(l, blocks[1], "pageRight"), { add: "copy", moveFrom: null });
  // A copy visible in this zone and nothing visible elsewhere: add another copy, nothing to move.
  const onlyHere = [
    { block: "notes.list", zone: "pageRight", hidden: true, settings: {} },
    { block: "notes.list~2", zone: "pageRight", hidden: false, settings: {} },
  ];
  assert.deepEqual(L.copyActions(onlyHere, blocks[1], "pageRight"), { add: "copy", moveFrom: null });
});

test("copyActions: visible in another zone → add a copy and move the first one seen there", () => {
  const l = withBase(); // base visible in pageRight, asked in pageLeft
  assert.deepEqual(L.copyActions(l, blocks[1], "pageLeft"), { add: "copy", moveFrom: "notes.list" });
  // A copy visible elsewhere: move that copy, not the hidden base.
  const withCopy = L.addCopy(withBase(), blocks, "notes.list", "pageLeft");
  assert.deepEqual(L.copyActions(withCopy, blocks[1], "pageRight"), { add: "copy", moveFrom: "notes.list~2" });
  // Both: the base visible here and a copy elsewhere → move the copy (the first one in another zone).
  const both = L.addCopy(withBase(), blocks, "notes.list", "pageLeft");
  assert.deepEqual(L.copyActions(both, blocks[1], "pageRight"), { add: "copy", moveFrom: "notes.list~2" });
});

test("copyActions: base hidden and copy visible → add a copy and move that copy", () => {
  const baseHidden = [
    { block: "notes.list", zone: "pageRight", hidden: true, settings: {} },
    { block: "notes.list~2", zone: "pageLeft", hidden: false, settings: {} },
  ];
  assert.deepEqual(L.copyActions(baseHidden, blocks[1], "pageRight"), { add: "copy", moveFrom: "notes.list~2" });
  // Asked in the copy's own zone: nothing to move, just add another copy.
  assert.deepEqual(L.copyActions(baseHidden, blocks[1], "pageLeft"), { add: "copy", moveFrom: null });
});

test("copyActions: not multiple, unknown block or rejected zone → null", () => {
  const l = withBase();
  assert.deepEqual(L.copyActions(l, blocks[0], "pageLeft"), { add: null, moveFrom: null }); // hello.text is not multiple
  assert.deepEqual(L.copyActions(l, blocks[1], "top"), { add: null, moveFrom: null }); // notes.list does not fit 'top'
  assert.deepEqual(L.copyActions(l, { id: "ghost", zones: ["pageRight"], defaultZone: "pageRight" }, "pageRight"), { add: null, moveFrom: null });
  // Empty layout, anything: no multiple → null; multiple with nothing → show.
  assert.deepEqual(L.copyActions([], blocks[0], "top"), { add: null, moveFrom: null });
});

test("the copy helpers reuse screenLayout (INSTANCE_SEP, baseOf, newInstanceId)", () => {
  assert.equal(S.INSTANCE_SEP, "~");
  assert.equal(S.baseOf("notes.list~3"), "notes.list");
  assert.equal(S.baseOf("notes.list"), "notes.list");
  assert.equal(S.newInstanceId("notes.list", ["notes.list", "notes.list~2"]), "notes.list~3");
});
