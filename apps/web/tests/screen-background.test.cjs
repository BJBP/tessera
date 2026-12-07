// Floating blocks over a background: parsing what was stored, editing, sizes and how they show on a phone.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  ANCHORS, anchorFlex, parseAnchors, blocksOnTop, addOnTop, removeOnTop, moveOnTop, shiftOnTop, setAnchorMode, setOnTop,
  fraction, coversTooMuch, isSmall, phoneLayout, COMPACT_BACKGROUND_WIDTH, isCompactBackground,
} = require("../src/core/screenBackground.ts");

const clone = (v) => JSON.parse(JSON.stringify(v));
const SLOT = (items, mode = "stack") => ({ mode, items });
const TOP = (block, extra) => ({ block, ...extra });

test("anchors are the nine positions in order", () => {
  assert.deepEqual(ANCHORS, ["tl", "t", "tr", "l", "c", "r", "bl", "b", "br"]);
});

test("isCompactBackground is true only for a positive width below the limit", () => {
  assert.equal(COMPACT_BACKGROUND_WIDTH, 900);
  assert.equal(isCompactBackground(0), false);
  assert.equal(isCompactBackground(390), true);
  assert.equal(isCompactBackground(899), true);
  assert.equal(isCompactBackground(900), false);
  assert.equal(isCompactBackground(1300), false);
});

test("anchorFlex aligns each anchor on both axes (column swaps the axes)", () => {
  assert.deepEqual(anchorFlex("tl"), { justifyContent: "flex-start", alignItems: "flex-start", flexDirection: "column" });
  assert.deepEqual(anchorFlex("t"), { justifyContent: "center", alignItems: "flex-start", flexDirection: "row" });
  assert.deepEqual(anchorFlex("tr"), { justifyContent: "flex-start", alignItems: "flex-end", flexDirection: "column" });
  assert.deepEqual(anchorFlex("l"), { justifyContent: "center", alignItems: "flex-start", flexDirection: "column" });
  assert.deepEqual(anchorFlex("c"), { justifyContent: "center", alignItems: "center", flexDirection: "row" });
  assert.deepEqual(anchorFlex("r"), { justifyContent: "center", alignItems: "flex-end", flexDirection: "column" });
  assert.deepEqual(anchorFlex("bl"), { justifyContent: "flex-end", alignItems: "flex-start", flexDirection: "column" });
  assert.deepEqual(anchorFlex("b"), { justifyContent: "center", alignItems: "flex-end", flexDirection: "row" });
  assert.deepEqual(anchorFlex("br"), { justifyContent: "flex-end", alignItems: "flex-end", flexDirection: "column" });
});

test("parseAnchors drops garbage, keeps the first of a repeated block and validates sizes and phone", () => {
  assert.deepEqual(parseAnchors(null), {});
  assert.deepEqual(parseAnchors("nope"), {});
  assert.deepEqual(parseAnchors([1, 2]), {});
  assert.deepEqual(parseAnchors({}), {});

  const raw = {
    tl: SLOT([TOP("a"), TOP("b", { w: 5, h: 101, phone: "weird" })]),
    c: SLOT([TOP("c", { w: "l", h: "auto", phone: "sheet" })], "tabs"),
    zz: SLOT([TOP("z")]),                 // unknown anchor -> ignored
    b: SLOT([]),                          // empty -> dropped
    r: SLOT([TOP("a")]),                  // 'a' already in tl -> dropped
    l: SLOT(["x", 5, null, { span: 1 }]), // invalid items -> anchor empty -> dropped
  };
  const before = clone(raw);
  assert.deepEqual(parseAnchors(raw), {
    tl: SLOT([TOP("a"), TOP("b")]),
    c: SLOT([TOP("c", { w: "l", h: "auto", phone: "sheet" })], "tabs"),
  });
  assert.deepEqual(raw, before, "the input is not mutated");
});

test("parseAnchors: a block repeated in two anchors is kept only in the first", () => {
  const raw = { tl: SLOT([TOP("a")]), br: SLOT([TOP("a"), TOP("b")]) };
  assert.deepEqual(parseAnchors(raw), { tl: SLOT([TOP("a")]), br: SLOT([TOP("b")]) });
});

test("parseAnchors: known drops unknown block ids", () => {
  const raw = { tl: SLOT([TOP("a"), TOP("gone")]) };
  assert.deepEqual(parseAnchors(raw, (id) => id !== "gone"), { tl: SLOT([TOP("a")]) });
});

test("parseAnchors: mode defaults to stack, valid percent and sizes kept", () => {
  const raw = { t: SLOT([TOP("a", { w: 10, h: 100 }), TOP("b", { w: "m", h: "s" })]) };
  assert.deepEqual(parseAnchors(raw), { t: SLOT([TOP("a", { w: 10, h: 100 }), TOP("b", { w: "m", h: "s" })]) });
});

test("blocksOnTop lists ids in ANCHORS order and item order", () => {
  assert.deepEqual(blocksOnTop({}), []);
  const a = {
    br: SLOT([TOP("x"), TOP("y")]),
    tl: SLOT([TOP("a")]),
  };
  assert.deepEqual(blocksOnTop(a), ["a", "x", "y"]);
});

test("addOnTop appends (stack on a fresh anchor, keeps mode otherwise) and never repeats", () => {
  const empty = {};
  const added = addOnTop(empty, "tl", "a", "l");
  assert.deepEqual(added, { tl: SLOT([TOP("a", { w: "l" })]) });
  assert.deepEqual(empty, {}, "the input is not mutated");

  const withTabs = { c: SLOT([TOP("a")], "tabs") };
  assert.deepEqual(addOnTop(withTabs, "c", "b"), { c: SLOT([TOP("a"), TOP("b")], "tabs") });
  assert.deepEqual(addOnTop(withTabs, "c", "a"), withTabs, "a block is only once on top");
});

test("removeOnTop drops the block and an anchor left empty", () => {
  const a = { tl: SLOT([TOP("a"), TOP("b")]), c: SLOT([TOP("c")]) };
  assert.deepEqual(removeOnTop(a, "b"), { tl: SLOT([TOP("a")]), c: SLOT([TOP("c")]) });
  assert.deepEqual(removeOnTop(a, "c"), { tl: SLOT([TOP("a"), TOP("b")]) });
  assert.deepEqual(removeOnTop(a, "gone"), a, "unknown block changes nothing");
});

test("moveOnTop keeps sizes and phone mode, ignores same anchor and unknown block", () => {
  const a = { tl: SLOT([TOP("a", { w: "s", phone: "sheet" })]), r: SLOT([TOP("b")]) };
  assert.deepEqual(moveOnTop(a, "a", "r"), { r: SLOT([TOP("b"), TOP("a", { w: "s", phone: "sheet" })]) });
  assert.deepEqual(moveOnTop(a, "a", "tl"), a, "same anchor changes nothing");
  assert.deepEqual(moveOnTop(a, "gone", "r"), a, "unknown block changes nothing");
});

test("shiftOnTop moves one place and stops at the edges", () => {
  const a = { tl: SLOT([TOP("a"), TOP("b"), TOP("c")]) };
  assert.deepEqual(shiftOnTop(a, "b", -1).tl.items.map((i) => i.block), ["b", "a", "c"]);
  assert.deepEqual(shiftOnTop(a, "b", 1).tl.items.map((i) => i.block), ["a", "c", "b"]);
  assert.deepEqual(shiftOnTop(a, "a", -1), a, "the first cannot go earlier");
  assert.deepEqual(shiftOnTop(a, "c", 1), a, "the last cannot go later");
  assert.deepEqual(shiftOnTop(a, "gone", 1), a, "unknown block changes nothing");
});

test("setAnchorMode changes the mode, missing anchor changes nothing", () => {
  const a = { tl: SLOT([TOP("a")]) };
  assert.deepEqual(setAnchorMode(a, "tl", "tabs"), { tl: SLOT([TOP("a")], "tabs") });
  assert.deepEqual(setAnchorMode(a, "c", "tabs"), a);
});

test("setOnTop changes only the given fields", () => {
  const a = { tl: SLOT([TOP("a", { w: "s", h: "m", phone: "float" })]) };
  assert.deepEqual(setOnTop(a, "a", { w: "l" }), { tl: SLOT([TOP("a", { w: "l", h: "m", phone: "float" })]) });
  assert.deepEqual(setOnTop(a, "a", { h: "auto", phone: "hidden" }),
    { tl: SLOT([TOP("a", { w: "s", h: "auto", phone: "hidden" })]) });
  assert.deepEqual(setOnTop(a, "gone", { w: "l" }), a);
});

test("fraction: sizes and defaults for each axis", () => {
  assert.equal(fraction(undefined, "w"), 0.34);
  assert.equal(fraction(undefined, "h"), 0.25);
  assert.equal(fraction("auto", "h"), 0.25);
  assert.equal(fraction("s", "w"), 0.2);
  assert.equal(fraction("m", "h"), 0.34);
  assert.equal(fraction("l", "w"), 0.5);
  assert.equal(fraction(10, "w"), 0.1);
  assert.equal(fraction(100, "h"), 1);
  assert.equal(fraction(50, "w"), 0.5);
});

test("coversTooMuch warns only above half of the background", () => {
  assert.equal(coversTooMuch(TOP("a", { w: "l", h: "l" })), false, "0.5 * 0.5 = 0.25");
  assert.equal(coversTooMuch(TOP("a", { w: "l", h: 100 })), false, "0.5 * 1 = 0.5, not above half");
  assert.equal(coversTooMuch(TOP("a", { w: 80, h: 80 })), true, "0.8 * 0.8 = 0.64");
  assert.equal(coversTooMuch(TOP("a", { w: 100, h: 100 })), true);
});

test("isSmall: width <= 0.2 and height <= 0.25", () => {
  assert.equal(isSmall(TOP("a", { w: "s", h: "s" })), true);
  assert.equal(isSmall(TOP("a", { w: "s", h: "m" })), false, "height 0.34 is too tall");
  assert.equal(isSmall(TOP("a", { w: "m", h: "s" })), false, "width 0.34 is too wide");
  assert.equal(isSmall(TOP("a")), false, "default width 0.34 is not small");
});

test("phoneLayout: every phone case lands in the right list", () => {
  const a = {
    tl: SLOT([TOP("strip", { phone: "float" })]),
    t: SLOT([TOP("strip2", { phone: "float" })]),
    tr: SLOT([TOP("strip3", { phone: "float" })]),
    c: SLOT([TOP("centre", { phone: "float" })]),
    l: SLOT([TOP("floatL", { phone: "float" })]),
    r: SLOT([TOP("floatR", { phone: "float" })]),
    bl: SLOT([TOP("sheetB", { phone: "sheet" })]),
    b: SLOT([TOP("hiddenB", { phone: "hidden" })]),
    br: SLOT([TOP("autoSmall", { w: "s", h: "s" }), TOP("autoBig"), TOP("noPhoneSmall", { w: "s", h: "s" })]),
  };
  const out = phoneLayout(a);
  const ids = (list) => list.map((i) => i.block);
  assert.deepEqual(ids(out.strip), ["strip", "strip2", "strip3"]);
  assert.deepEqual(ids(out.centre), ["centre"]);
  assert.deepEqual(ids(out.floating), ["floatL", "floatR", "autoSmall", "noPhoneSmall"]);
  assert.deepEqual(ids(out.sheet), ["sheetB", "autoBig"]);
  assert.ok(!ids(out.strip).includes("hiddenB") && !ids(out.sheet).includes("hiddenB"), "hidden is shown nowhere");
});

test("phoneLayout: a small auto block follows its anchor exactly like float", () => {
  const a = {
    t: SLOT([TOP("smallT", { w: "s", h: "s" }), TOP("bigT", { w: "l", h: "l" })]),
    c: SLOT([TOP("smallC", { w: "s", h: "s" })]),
    br: SLOT([TOP("smallBR", { w: "s", h: "s" })]),
  };
  const out = phoneLayout(a);
  const ids = (list) => list.map((i) => i.block);
  assert.deepEqual(ids(out.strip), ["smallT"], "small auto at t goes to strip");
  assert.deepEqual(ids(out.centre), ["smallC"], "small auto at c goes to centre");
  assert.deepEqual(ids(out.floating), ["smallBR"], "small auto at br goes to floating");
  assert.deepEqual(ids(out.sheet), ["bigT"], "a non-small auto block goes to the sheet");
});

test("parseScreen keeps bg (only when true) and anchors", () => {
  const { parseScreen } = require("../src/core/screenLayout.ts");
  const raw = JSON.stringify([
    { block: "bg", span: "row", bg: true, anchors: { tl: SLOT([TOP("search", { w: "l" })]) } },
    { block: "plain", span: 1, bg: false },
    { block: "emptyAnchors", span: 1, anchors: { tl: SLOT([]) } },
  ]);
  assert.deepEqual(parseScreen(raw), [
    { block: "bg", span: "row", bg: true, anchors: { tl: SLOT([TOP("search", { w: "l" })]) } },
    { block: "plain", span: 1 },
    { block: "emptyAnchors", span: 1 },
  ]);
});
