// Block screens: hidden titles (a block's and the screen's own, kept in the reserved '@screen' entry) and how a
// background's phone sheet starts.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  parseScreen, setTitleHidden, screenTitleHidden, setScreenTitleHidden, setSheetStart, usedIds, SCREEN_ENTRY,
} = require("../src/core/screenLayout.ts");

const A = { block: "a", span: 1 };
const B = { block: "b", span: "row", bg: true };

test("a block title can be hidden and shown again", () => {
  const hidden = setTitleHidden([A, B], "a", true);
  assert.equal(hidden[0].hideTitle, true);
  assert.equal(hidden[1].hideTitle, undefined);
  assert.equal("hideTitle" in setTitleHidden(hidden, "a", false)[0], false);
});

test("the screen title is kept in a reserved first entry, outside usedIds", () => {
  assert.equal(screenTitleHidden([A]), false);
  const hidden = setScreenTitleHidden([A, B], true);
  assert.equal(hidden[0].block, SCREEN_ENTRY);
  assert.equal(screenTitleHidden(hidden), true);
  assert.deepEqual(usedIds(hidden), ["a", "b"]);
  assert.deepEqual(setScreenTitleHidden(hidden, false), [A, B]);
  assert.equal(setScreenTitleHidden(setScreenTitleHidden(hidden, true), true).filter((e) => e.block === SCREEN_ENTRY).length, 1);
});

test("sheet start: tabs is the default and is not stored", () => {
  const half = setSheetStart([B], "b", "half");
  assert.equal(half[0].sheet, "half");
  assert.equal("sheet" in setSheetStart(half, "b", "tabs")[0], false);
});

test("parseScreen keeps the new options, puts the screen entry first and ignores bad values", () => {
  const raw = JSON.stringify([
    { block: "a", span: 1, hideTitle: true, sheet: "full" },
    { block: SCREEN_ENTRY, span: 1, hideTitle: true },
    { block: "b", span: 1, hideTitle: "yes", sheet: "huge" },
  ]);
  const out = parseScreen(raw, (id) => id === "a" || id === "b");
  assert.equal(out[0].block, SCREEN_ENTRY);
  assert.equal(out[1].hideTitle, true);
  assert.equal(out[1].sheet, "full");
  assert.equal("hideTitle" in out[2], false);
  assert.equal("sheet" in out[2], false);
  // A screen entry that hides nothing is dropped.
  assert.deepEqual(parseScreen(JSON.stringify([{ block: SCREEN_ENTRY, span: 1 }])), []);
});

test("a block on top can hide its title, and parseAnchors keeps it", () => {
  const { setOnTop, parseAnchors } = require("../src/core/screenBackground.ts");
  const anchors = { tl: { mode: "stack", items: [{ block: "x" }] } };
  const hidden = setOnTop(anchors, "x", { hideTitle: true });
  assert.equal(hidden.tl.items[0].hideTitle, true);
  assert.equal("hideTitle" in setOnTop(hidden, "x", { hideTitle: false }).tl.items[0], false);
  assert.equal(parseAnchors(JSON.parse(JSON.stringify(hidden))).tl.items[0].hideTitle, true);
  assert.equal("hideTitle" in parseAnchors({ tl: { mode: "stack", items: [{ block: "x", hideTitle: 1 }] } }).tl.items[0], false);
});

test("sideCover: widest block along each side, 0 when the side is empty", () => {
  const { sideCover } = require("../src/core/screenBackground.ts");
  const anchors = { l: { mode: "stack", items: [{ block: "a", w: 26 }] }, bl: { mode: "stack", items: [{ block: "b", w: "s" }] }, t: { mode: "stack", items: [{ block: "c", w: "l" }] } };
  assert.equal(sideCover(anchors, "left"), 0.26);
  assert.equal(sideCover(anchors, "right"), 0);
});
