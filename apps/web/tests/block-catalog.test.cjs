// Block catalog (pure): accent-insensitive search where every word must match, and grouping
// with the user's own blocks last. No DOM, no network.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { searchBlocks, groupBlocks, normalize } = require("../src/core/blockCatalog.ts");

const blocks = [
  { id: "chart.basic", label: "Chart", description: "Bars, lines and pies", keywords: "data example", group: "Charts" },
  { id: "clock.time", label: "Clock", description: "Café au lait", keywords: "timezone", group: "Clocks" },
  { id: "hello.text", label: "Hello", description: "A text block", keywords: "", group: "Hello" },
  { id: "notes.list", label: "Notes", description: "Saved notes", keywords: "", group: "My blocks", mine: true },
];

test("normalize removes accents and lowercases", () => {
  assert.equal(normalize("Café CAFÉ"), "cafe cafe");
});

test("searchBlocks finds by label ignoring case", () => {
  assert.deepEqual(searchBlocks(blocks, "CLOCK").map((b) => b.id), ["clock.time"]);
});

test("searchBlocks ignores accents in the text and the data", () => {
  assert.deepEqual(searchBlocks(blocks, "cafe").map((b) => b.id), ["clock.time"]);
  assert.deepEqual(searchBlocks(blocks, "time").map((b) => b.id), ["clock.time"]);
});

test("searchBlocks requires every word to appear (in label, description, keywords or group)", () => {
  assert.deepEqual(searchBlocks(blocks, "saved notes").map((b) => b.id), ["notes.list"]);
  assert.deepEqual(searchBlocks(blocks, "bars").map((b) => b.id), ["chart.basic"]);
  assert.deepEqual(searchBlocks(blocks, "timezone").map((b) => b.id), ["clock.time"]);
  assert.deepEqual(searchBlocks(blocks, "charts").map((b) => b.id), ["chart.basic"]);
});

test("searchBlocks with empty text returns all blocks", () => {
  assert.deepEqual(searchBlocks(blocks, "").map((b) => b.id), blocks.map((b) => b.id));
  assert.deepEqual(searchBlocks(blocks, "   ").map((b) => b.id), blocks.map((b) => b.id));
});

test("groupBlocks keeps order of appearance and puts «My blocks» last", () => {
  const groups = groupBlocks(blocks);
  assert.deepEqual(groups.map((g) => g.group), ["Charts", "Clocks", "Hello", "My blocks"]);
  assert.deepEqual(groups[0].blocks.map((b) => b.id), ["chart.basic"]);
  assert.deepEqual(groups[3].blocks.map((b) => b.id), ["notes.list"]);
});

test("groupBlocks merges own blocks and still lists them last", () => {
  const mixed = [blocks[3], blocks[0], blocks[2]];
  assert.deepEqual(groupBlocks(mixed).map((g) => g.group), ["Charts", "Hello", "My blocks"]);
});
