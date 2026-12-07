// Module kind (pure): grouping the Settings › Modules list by what each module contributes
// (blocks, both, fixed, interface).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { moduleKind, MODULE_KINDS } = require("../src/core/moduleKind.ts");

test("MODULE_KINDS is blocks, both, fixed, interface (the section order)", () => {
  assert.deepEqual(MODULE_KINDS, ["blocks", "both", "fixed", "interface"]);
});

test("moduleKind: interface wins even with blocks and pages", () => {
  assert.equal(moduleKind({ category: "interface" }), "interface");
  assert.equal(moduleKind({ category: "interface", screenBlocks: [{}], screens: [{}], pages: [{}], blocks: [{}] }), "interface",
    "a look-and-frame module stays interface even if it also brings blocks and pages");
});

test("moduleKind: only screenBlocks is blocks", () => {
  assert.equal(moduleKind({ category: "operation", screenBlocks: [{}] }), "blocks");
});

test("moduleKind: only screens is blocks", () => {
  assert.equal(moduleKind({ category: "operation", screens: [{}] }), "blocks");
});

test("moduleKind: blocks + pages is both", () => {
  assert.equal(moduleKind({ category: "operation", screenBlocks: [{}], pages: [{}] }), "both");
});

test("moduleKind: screens + blocks is both", () => {
  assert.equal(moduleKind({ category: "operation", screens: [{}], blocks: [{}] }), "both");
});

test("moduleKind: both screens and pages is both", () => {
  assert.equal(moduleKind({ category: "operation", screens: [{}], pages: [{}] }), "both");
});

test("moduleKind: empty lists do not count, so it is fixed", () => {
  assert.equal(moduleKind({ category: "operation", screenBlocks: [], screens: [], pages: [], blocks: [] }), "fixed",
    "empty arrays are not pieces");
});

test("moduleKind: empty pages / blocks do not make a blocks module «both»", () => {
  assert.equal(moduleKind({ category: "operation", screenBlocks: [{}], pages: [], blocks: [] }), "blocks",
    "empty ready-made lists leave it as plain blocks");
});

test("moduleKind: nothing at all is fixed", () => {
  assert.equal(moduleKind({ category: "operation" }), "fixed");
});

test("moduleKind: pages alone (no blocks) is fixed, not both", () => {
  assert.equal(moduleKind({ category: "operation", pages: [{}] }), "fixed",
    "ready-made parts without blocks are just fixed");
});
