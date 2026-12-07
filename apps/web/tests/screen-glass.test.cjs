// Screen glass: the look of the blocks on top of a background. Pure logic, required from the .ts sources.
const { test } = require("node:test");
const assert = require("node:assert/strict");

const { parseScreen, parseLook } = require("../src/core/screenLayout.ts");
const { parseAnchors, setOnTop, lookOf } = require("../src/core/screenBackground.ts");

// ── parseScreen keeps a valid look, clamps out-of-range and drops junk ──
test("parseScreen keeps a valid look on a background entry", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "glass", alpha: 40, blur: 12 } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.deepEqual(out[0].look, { effect: "glass", alpha: 40, blur: 12 });
});

test("parseScreen keeps a look with only an effect (defaults elsewhere)", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "curved" } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.deepEqual(out[0].look, { effect: "curved" });
});

test("parseScreen clamps alpha/blur out of range, like glassStyle", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "glass", alpha: 99, blur: 80 } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.deepEqual(out[0].look, { effect: "glass", alpha: 70, blur: 30 });
});

test("parseScreen clamps negative alpha/blur to 0", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "glass", alpha: -5, blur: -1 } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.deepEqual(out[0].look, { effect: "glass", alpha: 0, blur: 0 });
});

test("parseScreen rounds decimal alpha/blur", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "glass", alpha: 40.4, blur: 12.6 } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.deepEqual(out[0].look, { effect: "glass", alpha: 40, blur: 13 });
});

test("parseScreen drops a look with an unknown effect", () => {
  const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look: { effect: "neon" } }]);
  const out = parseScreen(raw, (id) => id === "b");
  assert.equal("look" in out[0], false);
});

test("parseScreen drops a look that is not an object", () => {
  for (const look of ["glass", 42, ["glass"], null]) {
    const raw = JSON.stringify([{ block: "b", span: 1, bg: true, look }]);
    const out = parseScreen(raw, (id) => id === "b");
    assert.equal("look" in out[0], false, `look ${JSON.stringify(look)} is dropped`);
  }
});

test("parseScreen without a look leaves it absent", () => {
  const out = parseScreen(JSON.stringify([{ block: "b", span: 1 }]), (id) => id === "b");
  assert.equal("look" in out[0], false);
});

test("parseLook keeps {effect: \"solid\"} as a choice (it is no longer the default)", () => {
  assert.deepEqual(parseLook({ effect: "solid" }), { effect: "solid" });
  assert.deepEqual(parseLook({ effect: "glass", alpha: 70, blur: 12 }), { effect: "glass", alpha: 70, blur: 12 });
  assert.deepEqual(parseLook({ effect: "curved" }), { effect: "curved" });
  assert.equal(parseLook({ effect: "neon" }), undefined);
  assert.equal(parseLook(undefined), undefined);
});

// ── parseAnchors keeps a valid item look, drops an invalid one ──
test("parseAnchors keeps a valid item look", () => {
  const out = parseAnchors({ tl: { mode: "stack", items: [{ block: "x", look: "glass" }] } });
  assert.equal(out.tl.items[0].look, "glass");
});

test("parseAnchors keeps every valid effect and drops junk", () => {
  for (const v of ["solid", "glass", "curved"]) {
    const out = parseAnchors({ tl: { mode: "stack", items: [{ block: "x", look: v }] } });
    assert.equal(out.tl.items[0].look, v);
  }
  for (const v of ["neon", 1, {}, null]) {
    const out = parseAnchors({ tl: { mode: "stack", items: [{ block: "x", look: v }] } });
    assert.equal("look" in out.tl.items[0], false, `look ${JSON.stringify(v)} is dropped`);
  }
});

test("parseAnchors without a look leaves it absent", () => {
  const out = parseAnchors({ tl: { mode: "stack", items: [{ block: "x" }] } });
  assert.equal("look" in out.tl.items[0], false);
});

// ── setOnTop sets and removes look ──
test("setOnTop sets a look and removes it with undefined", () => {
  const anchors = { tl: { mode: "stack", items: [{ block: "x" }] } };
  const withLook = setOnTop(anchors, "x", { look: "curved" });
  assert.equal(withLook.tl.items[0].look, "curved");
  const removed = setOnTop(withLook, "x", { look: undefined });
  assert.equal("look" in removed.tl.items[0], false);
});

test("setOnTop keeps a look across other patches and parse round-trips it", () => {
  const anchors = { tl: { mode: "stack", items: [{ block: "x", look: "glass" }] } };
  const moved = setOnTop(anchors, "x", { w: 40 });
  assert.equal(moved.tl.items[0].look, "glass");
  const round = parseAnchors(JSON.parse(JSON.stringify(moved)));
  assert.equal(round.tl.items[0].look, "glass");
});

// ── lookOf: item effect wins, else the screen's, else solid; alpha/blur always the screen's ──
test("lookOf: item effect wins over the screen", () => {
  assert.deepEqual(lookOf({ effect: "glass", alpha: 30, blur: 8 }, "curved"), { effect: "curved", alpha: 30, blur: 8 });
});

test("lookOf: screen effect is the default", () => {
  assert.deepEqual(lookOf({ effect: "glass", alpha: 30, blur: 8 }, undefined), { effect: "glass", alpha: 30, blur: 8 });
});

test("lookOf: nothing gives glass by default", () => {
  assert.deepEqual(lookOf(undefined, undefined), { effect: "glass" });
});

test("lookOf: alpha/blur come from the screen only", () => {
  assert.deepEqual(lookOf({ effect: "glass", alpha: 55, blur: 20 }, "solid"), { effect: "solid", alpha: 55, blur: 20 });
});

test("lookOf: missing alpha/blur fall back to glassStyle defaults", () => {
  assert.deepEqual(lookOf({ effect: "glass" }, undefined), { effect: "glass" });
});
