// Panel surface: solid gives no style; glass and curved give a see-through background and a blur, within limits.
// Default: glass, transparency 70 %, blur 12 px (glass.DEFAULT_*).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { panelEffect, glassStyle, DEFAULT_EFFECT, DEFAULT_ALPHA, DEFAULT_BLUR } = require("../src/core/glass.ts");

const bg = (a) => `color-mix(in srgb, var(--color-surface) ${100 - a}%, transparent)`;

test("effect: known values pass, the rest is glass by default", () => {
  assert.equal(panelEffect({ effect: "glass" }), "glass");
  assert.equal(panelEffect({ effect: "curved" }), "curved");
  assert.equal(panelEffect({ effect: "solid" }), "solid");
  assert.equal(panelEffect({ effect: "neon" }), DEFAULT_EFFECT, "an unknown effect defaults to glass");
  assert.equal(panelEffect(undefined), DEFAULT_EFFECT, "no stored effect defaults to glass");
});
test("solid gives no style", () => assert.deepEqual(glassStyle({ effect: "solid", alpha: 50 }), {}));
test("missing settings give the glass default (not empty)", () => assert.deepEqual(glassStyle(undefined),
  { background: bg(DEFAULT_ALPHA), backdropFilter: `blur(${DEFAULT_BLUR}px) saturate(1.4)` }));
test("glass uses the defaults", () => assert.deepEqual(glassStyle({ effect: "glass" }),
  { background: bg(DEFAULT_ALPHA), backdropFilter: `blur(${DEFAULT_BLUR}px) saturate(1.4)` }));
test("glass alpha default is 70 and blur default is 12", () => {
  assert.deepEqual(glassStyle({ effect: "glass", alpha: undefined, blur: undefined }),
    { background: bg(DEFAULT_ALPHA), backdropFilter: `blur(${DEFAULT_BLUR}px) saturate(1.4)` });
});
test("a saved solid stays solid and still gives no style", () => {
  assert.equal(panelEffect({ effect: "solid" }), "solid");
  assert.deepEqual(glassStyle({ effect: "solid" }), {});
  assert.deepEqual(glassStyle({ effect: "solid", alpha: 10, blur: 5 }), {});
});
test("glass keeps a saved alpha even when blur is missing", () => {
  assert.deepEqual(glassStyle({ effect: "glass", alpha: 25 }),
    { background: bg(25), backdropFilter: `blur(${DEFAULT_BLUR}px) saturate(1.4)` });
});
test("glass keeps a saved blur even when alpha is missing", () => {
  assert.deepEqual(glassStyle({ effect: "glass", blur: 8 }),
    { background: bg(DEFAULT_ALPHA), backdropFilter: "blur(8px) saturate(1.4)" });
});
test("glassStyle defaults use the exported constants", () => {
  assert.equal(DEFAULT_ALPHA, 70);
  assert.equal(DEFAULT_BLUR, 12);
  assert.equal(DEFAULT_EFFECT, "glass");
});
test("glass uses given values", () => assert.deepEqual(glassStyle({ effect: "glass", alpha: 25, blur: 4 }),
  { background: bg(25), backdropFilter: "blur(4px) saturate(1.4)" }));
test("values above the limits are clamped", () => assert.deepEqual(glassStyle({ effect: "glass", alpha: 99, blur: 80 }),
  { background: bg(70), backdropFilter: "blur(30px) saturate(1.4)" }));
test("values below the limits are clamped", () => assert.deepEqual(glassStyle({ effect: "glass", alpha: -5, blur: -1 }),
  { background: bg(0), backdropFilter: "blur(0px) saturate(1.4)" }));
test("NaN and strings use the defaults (70 % alpha, 12 px blur)", () => assert.deepEqual(glassStyle({ effect: "glass", alpha: NaN, blur: "9" }),
  { background: bg(DEFAULT_ALPHA), backdropFilter: `blur(${DEFAULT_BLUR}px) saturate(1.4)` }));
test("decimals are rounded", () => assert.equal(glassStyle({ effect: "glass", blur: 3.6 }).backdropFilter, "blur(4px) saturate(1.4)"));
test("curved with a lens id adds the lens first", () => assert.equal(glassStyle({ effect: "curved" }, "lens-right").backdropFilter,
  "url(#lens-right) blur(12px) saturate(1.4)"));
test("curved without a lens id is plain glass", () => assert.equal(glassStyle({ effect: "curved" }).backdropFilter, "blur(12px) saturate(1.4)"));
test("glass ignores the lens id", () => assert.equal(glassStyle({ effect: "glass" }, "x").backdropFilter, "blur(12px) saturate(1.4)"));
