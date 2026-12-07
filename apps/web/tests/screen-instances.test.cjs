// Block screens: multiple copies of a block (instance ids), per-block settings on a loose entry and on a
// block that sits on top of a background, and that parseScreen/parseAnchors keep those settings.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  baseOf, newInstanceId, usedIds, setEntrySettings, parseBlockSettings, parseScreen, INSTANCE_SEP,
} = require("../src/core/screenLayout.ts");
const { parseAnchors, setOnTopSettings } = require("../src/core/screenBackground.ts");

const SLOT = (items, mode = "stack") => ({ mode, items });
const TOP = (block, extra) => ({ block, ...extra });

test("baseOf returns the part before the instance separator", () => {
  assert.equal(baseOf("notes.list~2"), "notes.list");
  assert.equal(baseOf("notes.list"), "notes.list");
  assert.equal(baseOf("hello:text"), "hello:text");
  assert.equal(baseOf(`notes.list${INSTANCE_SEP}10`), "notes.list");
});

test("newInstanceId: base when free, then ~2, ~3… the first free", () => {
  assert.equal(newInstanceId("notes.list", []), "notes.list");
  assert.equal(newInstanceId("notes.list", ["notes.list"]), "notes.list~2");
  assert.equal(newInstanceId("notes.list", ["notes.list", "notes.list~2"]), "notes.list~3");
  assert.equal(newInstanceId("notes.list", ["notes.list", "notes.list~3"]), "notes.list~2", "skips the taken ~3");
});

test("usedIds lists every entry plus the blocks on top of a background", () => {
  const entries = [
    { block: "bg", span: "row", bg: true, anchors: { tl: SLOT([TOP("notes.list"), TOP("notes.list~2")]) } },
    { block: "list", span: 1 },
  ];
  assert.deepEqual(usedIds(entries), ["bg", "notes.list", "notes.list~2", "list"]);
  assert.deepEqual(usedIds([]), []);
});

test("parseBlockSettings keeps a clean flat object and drops garbage", () => {
  assert.equal(parseBlockSettings(null), undefined);
  assert.equal(parseBlockSettings("nope"), undefined);
  assert.equal(parseBlockSettings([1, 2]), undefined);
  assert.equal(parseBlockSettings({}), undefined);
  assert.deepEqual(parseBlockSettings({ name: "Rooms", show: "x" }), { name: "Rooms", show: "x" });

  // bad keys, non-string values and too-long values are dropped
  assert.deepEqual(parseBlockSettings({ "bad key": "v", ok: "v", "": "x", n: 5, long: "a".repeat(201) }), { ok: "v" });
  assert.equal(parseBlockSettings({ n: 5, long: "a".repeat(201) }), undefined, "nothing valid left");

  // at most 20 keys are kept
  const many = {};
  for (let i = 0; i < 25; i += 1) many[`k${i}`] = "v";
  const parsed = parseBlockSettings(many);
  assert.equal(Object.keys(parsed).length, 20);
});

test("setEntrySettings merges a patch and deletes keys with \"\"", () => {
  const entries = [{ block: "notes.list", span: 1, settings: { show: "a", name: "One" } }, { block: "list", span: 1 }];
  assert.deepEqual(setEntrySettings(entries, "notes.list", { name: "Two" }),
    [{ block: "notes.list", span: 1, settings: { show: "a", name: "Two" } }, { block: "list", span: 1 }]);
  // "" deletes; removing the last key drops settings entirely
  assert.deepEqual(setEntrySettings(entries, "notes.list", { show: "", name: "" }),
    [{ block: "notes.list", span: 1 }, { block: "list", span: 1 }]);
  // a block without settings gains them
  assert.deepEqual(setEntrySettings(entries, "list", { name: "Lista" })[1], { block: "list", span: 1, settings: { name: "Lista" } });
});

test("setOnTopSettings merges a patch and deletes keys with \"\"", () => {
  const anchors = { tl: SLOT([TOP("a", { settings: { show: "x", name: "One" } }), TOP("b")]) };
  assert.deepEqual(setOnTopSettings(anchors, "a", { name: "Two" }),
    { tl: SLOT([TOP("a", { settings: { show: "x", name: "Two" } }), TOP("b")]) });
  assert.deepEqual(setOnTopSettings(anchors, "a", { show: "", name: "" }),
    { tl: SLOT([TOP("a"), TOP("b")]) }, "the last key removed drops settings");
  assert.deepEqual(setOnTopSettings(anchors, "b", { name: "B" }),
    { tl: SLOT([TOP("a", { settings: { show: "x", name: "One" } }), TOP("b", { settings: { name: "B" } })]) });
});

test("parseScreen keeps valid settings and drops invalid ones", () => {
  const raw = JSON.stringify([
    { block: "notes.list", span: 1, settings: { name: "Rooms", bad: 5 } },
    { block: "notes.list~2", span: 1, settings: "nope" },
    { block: "list", span: 1 },
  ]);
  assert.deepEqual(parseScreen(raw), [
    { block: "notes.list", span: 1, settings: { name: "Rooms" } },
    { block: "notes.list~2", span: 1 },
    { block: "list", span: 1 },
  ]);
});

test("parseAnchors keeps valid settings on the blocks on top", () => {
  const raw = { tl: SLOT([TOP("a", { settings: { name: "One", bad: 5 } }), TOP("b", { settings: 7 })]) };
  assert.deepEqual(parseAnchors(raw), {
    tl: SLOT([TOP("a", { settings: { name: "One" } }), TOP("b")]),
  });
});
