// Interface presets (pure): applying a preset, recognising the one in use, and the user's saved presets.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const L = require("../src/core/layout.ts");
const P = require("../src/core/presets.ts");

const blocks = [
  { id: "chart.basic", zones: ["top"], defaultZone: "top" },
  { id: "clock.time", zones: ["top"], defaultZone: "top" },
  { id: "hello.text", zones: ["left", "bottom"], defaultZone: "left", mobileZone: "bottom" },
  { id: "image.background", zones: ["pageLeft", "pageRight"], defaultZone: "pageLeft" },
];
const visible = (l) => P.visibleZones(l);
const complete = { id: "complete", title: "t", description: "d", layout: {} };
const simple = { id: "simple", title: "t", description: "d", style: "compact",
  layout: { desktop: { top: ["chart.basic"], left: ["hello.text"], pageRight: ["image.background"] }, mobile: { top: ["chart.basic"], bottom: ["hello.text"] } } };

test("a preset shows what it lists, in order, and hides everything else; a missing device gets the defaults", () => {
  const l = P.applyPreset(simple, blocks);
  assert.deepEqual(visible(l.desktop), { top: ["chart.basic"], left: ["hello.text"], pageRight: ["image.background"] });
  assert.equal(l.desktop.find((p) => p.block === "clock.time").hidden, true);
  assert.deepEqual(visible(l.mobile), { top: ["chart.basic"], bottom: ["hello.text"] });
  assert.deepEqual(P.applyPreset(complete, blocks).mobile, L.defaultDeviceLayout(blocks, "mobile"));
});

test("unknown blocks (module not installed) and zones a block refuses are skipped; block options are kept", () => {
  const odd = { id: "x", title: "t", description: "d", layout: { desktop: { top: ["ghost", "chart.basic", "hello.text"] } } };
  const current = { desktop: L.setBlockSettings(L.defaultDeviceLayout(blocks), "chart.basic", { showTenant: false }), mobile: L.defaultDeviceLayout(blocks, "mobile") };
  const d = P.applyPreset(odd, blocks, current).desktop;
  assert.deepEqual(visible(d), { top: ["chart.basic"] });
  assert.equal(d.length, blocks.length, "every block still has a placement");
  assert.deepEqual(d.find((p) => p.block === "chart.basic").settings, { showTenant: false });
});

test("the preset in use is recognised; a hand change is «Custom»; a preset with a style needs that style", () => {
  const presets = [complete, simple];
  const def = { desktop: L.defaultDeviceLayout(blocks), mobile: L.defaultDeviceLayout(blocks, "mobile") };
  assert.equal(P.matchingPreset(def, null, presets, blocks).id, "complete");
  const s = P.applyPreset(simple, blocks);
  assert.equal(P.matchingPreset(s, "compact", presets, blocks).id, "simple");
  assert.equal(P.matchingPreset(s, "material", presets, blocks), null);
  assert.equal(P.matchingPreset({ ...s, desktop: L.setHidden(s.desktop, "chart.basic", true) }, "compact", presets, blocks), null);
});

test("user presets: saved from a layout, read back, malformed ones dropped, ids never clash", () => {
  const l = P.applyPreset(simple, blocks);
  const mine = P.presetFromLayout("own-1", " Turno noche ", l, "compact");
  assert.equal(mine.own, true);
  const raw = JSON.stringify([mine, { id: "bad" }, { id: "b2", title: "", layout: {} }, { id: "b3", title: "x", layout: { desktop: { top: [5] } } }, "junk"]);
  const back = P.parseUserPresets(raw);
  assert.deepEqual(back.map((p) => p.id), ["own-1"]);
  assert.equal(P.matchingPreset(l, "compact", back, blocks).id, "own-1");
  assert.deepEqual(P.parseUserPresets("{"), []);
  assert.equal(P.newPresetId([{ id: "own-2" }, { id: "own-3" }]), "own-4");
  assert.equal(P.newPresetId([]), "own-1");
});
