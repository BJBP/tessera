// Fixes found in the browser after phase 4: the block options window has inner margins, «Move» names its block,
// the chart leaves room above the tallest bar and names its months from the translations.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { barRects } = require("../src/modules/chart/geometry.ts");

const root = path.resolve(process.cwd());
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

test("the block options window (⚙) has inner margins", () => {
  assert.match(read("src/core/ui/BlockScreen.tsx"), /open=\{!!gearEntry\}[\s\S]*?contentClassName="px-4 sm:px-6 py-4"/);
});

test("the move action names the block in its label and in its text", () => {
  const source = read("src/core/ui/BackgroundSettings.tsx");
  assert.match(source, /label=\{t\('block_ui\.screen\.move', \{ name: nameOf\(item\.block\) \}\)\}/);
  assert.match(source, /\{t\('block_ui\.screen\.move', \{ name: nameOf\(item\.block\) \}\)\}/);
});

test("the tallest bar leaves room above it for its value", () => {
  // The value is written 4 px above the bar with 11 px text: the top of the text must stay inside the box.
  const [bar] = barRects([{ label: "a", value: 80 }, { label: "b", value: 10 }], 200, 200);
  assert.ok(bar.y >= 15, `the tallest bar starts at ${bar.y} px, below the 15 px the value needs`);
});

test("the chart names its months from the translations, not from the server", () => {
  const chart = read("src/modules/chart/ChartBlock.tsx");
  assert.ok(chart.includes("t(`chart.months.${p.label}`"), "the labels go through the translations");
  for (const fn of ["barRects(named,", "linePoints(named,", "pieSlices(named)"]) {
    assert.ok(chart.includes(fn), `${fn} draws the named points`);
  }
});
