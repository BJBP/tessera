// Module data from module.json via core/moduleJson.ts (fromModuleJson): copies the fields and defaults
// the missing ones. Pure, no DOM, no network.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { fromModuleJson } = require("../src/core/moduleJson.ts");

test("fromModuleJson copies the fields and fills the missing ones (requires: [])", () => {
  const meta = { id: "x", name: "k.name", description: "k.desc", version: "1.2.3", category: "operation" };
  assert.deepEqual(fromModuleJson(meta), {
    id: "x", name: "k.name", description: "k.desc", version: "1.2.3", category: "operation", type: undefined,
    base: undefined, enabledByDefault: undefined, requires: [], licenseFeature: undefined,
  });
  const full = { ...meta, base: true, enabledByDefault: false, requires: ["a"], licenseFeature: "ANPR" };
  const out = fromModuleJson(full);
  assert.equal(out.base, true);
  assert.equal(out.enabledByDefault, false);
  assert.deepEqual(out.requires, ["a"]);
  assert.equal(out.licenseFeature, "ANPR");
});

test("fromModuleJson refuses an unknown category", () => {
  assert.throws(() => fromModuleJson({ id: "x", name: "n", description: "d", version: "1.0.0", category: "other" }), /category/);
});
