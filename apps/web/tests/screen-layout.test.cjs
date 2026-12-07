// Block screens: automatic columns, block widths («rest» fills the row), and reading what was stored.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { columnsFor, spansFor, parseScreen, moveEntry, addEntry, removeEntry, setSpan } = require("../src/core/screenLayout.ts");

const E = (block, span = 1) => ({ block, span });

test("columns are automatic: phone 1, tablet 2, desktop 3", () => {
  assert.equal(columnsFor(366), 1);
  assert.equal(columnsFor(796), 2);
  assert.equal(columnsFor(1204), 3);
  assert.equal(columnsFor(0), 1);
  assert.equal(columnsFor(NaN), 1);
});

test("fixed widths wrap to a new row when they do not fit", () => {
  assert.deepEqual(spansFor([E("a"), E("b"), E("c")], 3), [1, 1, 1]);
  assert.deepEqual(spansFor([E("a", 2), E("b", 2)], 3), [2, 2]);
  assert.deepEqual(spansFor([E("a", "row"), E("b")], 3), [3, 1]);
  assert.deepEqual(spansFor([E("a", 2), E("b", "row")], 1), [1, 1], "on a phone everything is one column");
});

test("«rest» fills what the row has left, before or after a fixed block", () => {
  assert.deepEqual(spansFor([E("list"), E("map", "rest")], 3), [1, 2]);
  assert.deepEqual(spansFor([E("map", "rest"), E("list")], 3), [2, 1], "the block after it keeps its column");
  assert.deepEqual(spansFor([E("list"), E("map", "rest")], 2), [1, 1]);
  assert.deepEqual(spansFor([E("map", "rest")], 3), [3], "alone, the whole row");
  assert.deepEqual(spansFor([E("a"), E("b"), E("c"), E("map", "rest")], 3), [1, 1, 1, 3], "a full row starts a new one");
});

test("stored screens: invalid entries, repeats and unknown blocks are dropped", () => {
  assert.equal(parseScreen(null), null);
  assert.equal(parseScreen("{bad"), null);
  assert.equal(parseScreen('{"a":1}'), null);
  const raw = JSON.stringify([{ block: "a", span: "rest" }, { block: "a" }, { block: "b", span: 7 }, { block: "gone" }, "x", { span: 1 }]);
  assert.deepEqual(parseScreen(raw, (id) => id !== "gone"), [E("a", "rest"), E("b", 1)]);
});

test("editing: move, add once, remove and change width", () => {
  const s = [E("a"), E("b")];
  assert.deepEqual(moveEntry(s, 1, -1), [E("b"), E("a")]);
  assert.deepEqual(moveEntry(s, 0, -1), s, "the first cannot go up");
  assert.deepEqual(addEntry(s, "c"), [E("a"), E("b"), E("c")]);
  assert.deepEqual(addEntry(s, "a"), s, "a block is only once on a screen");
  assert.deepEqual(removeEntry(s, "a"), [E("b")]);
  assert.deepEqual(setSpan(s, "b", "row"), [E("a"), E("b", "row")]);
});

const { moveBefore, setHeight, heightAllowed, effectiveHeight } = require("../src/core/screenLayout.ts");

test("height: allowed choices follow the block minimum; a background is never automatic", () => {
  assert.equal(heightAllowed("auto"), true);
  assert.equal(heightAllowed("auto", "m"), false, "a block with a minimum is never automatic");
  assert.equal(heightAllowed("s", "m"), false);
  assert.equal(heightAllowed("l", "m"), true);
  assert.equal(heightAllowed("auto", "auto", true), false, "a background needs a fixed height");
  assert.equal(effectiveHeight(undefined), "auto");
  assert.equal(effectiveHeight("s", "m"), "m", "raised to the minimum");
  assert.equal(effectiveHeight("auto", "auto", true), "m");
  assert.equal(effectiveHeight("full", "m"), "full");
});

test("stored heights are kept; drag and drop moves a block before another", () => {
  assert.deepEqual(parseScreen(JSON.stringify([{ block: "a", span: 1, height: "l" }, { block: "b", height: "huge" }])),
    [{ block: "a", span: 1, height: "l" }, { block: "b", span: 1 }]);
  const s = [E("a"), E("b"), E("c")];
  assert.deepEqual(moveBefore(s, "c", "a").map((e) => e.block), ["c", "a", "b"]);
  assert.deepEqual(moveBefore(s, "a", "c").map((e) => e.block), ["b", "a", "c"]);
  assert.deepEqual(moveBefore(s, "x", "a"), s);
  assert.deepEqual(setHeight(s, "b", "full")[1], { block: "b", span: 1, height: "full" });
});
