// Image block: the picture address is a path on this server or an https address; anything else falls back.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { safeImageUrl, SAMPLE_BACKGROUND } = require("../src/modules/image/url.ts");

test("the sample background is an SVG shipped with the panel", () => {
  assert.equal(SAMPLE_BACKGROUND, "/sample-background.svg");
});

test("a path on this server and an https address are kept", () => {
  assert.equal(safeImageUrl("/photos/office.jpg"), "/photos/office.jpg");
  assert.equal(safeImageUrl("https://example.test/a.png"), "https://example.test/a.png");
  assert.equal(safeImageUrl("  /padded.png  "), "/padded.png");
});

test("other addresses fall back to the sample background", () => {
  for (const bad of ["javascript:alert(1)", "http://example.test/a.png", "//evil.test/a.png", "/\\evil.test/a.png",
    "data:image/svg+xml;base64,AAAA", "", "   ", null, undefined, 42]) {
    assert.equal(safeImageUrl(bad), SAMPLE_BACKGROUND, `falls back for ${JSON.stringify(bad)}`);
  }
});
