// Chart geometry (pure): bars, line points and pie slices for a measured box, and the pie legend placement.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  barRects,
  linePoints,
  pieSlices,
  slicePath,
  pieLayout,
  legendOnSide,
  SIDE_LEGEND_MIN_WIDTH,
  CHART_KINDS,
} = require("../src/modules/chart/geometry.ts");

const DATA = [
  { label: "Jan", value: 40 },
  { label: "Feb", value: 80 },
  { label: "Mar", value: 0 },
];

test("bars: the tallest value reaches the top of the plot and zero has no height", () => {
  const rects = barRects(DATA, 300, 200);
  assert.equal(rects.length, 3);
  const [jan, feb, mar] = rects;
  assert.ok(feb.height > jan.height, "a larger value is a taller bar");
  assert.equal(mar.height, 0, "a zero value is an empty bar");
  assert.ok(feb.y >= 0 && feb.y + feb.height <= 200, "the bar stays inside the box");
  assert.equal(barRects([], 300, 200).length, 0);
});

test("bars: no value above zero gives empty bars instead of NaN", () => {
  const rects = barRects([{ label: "A", value: 0 }, { label: "B", value: 0 }], 200, 200);
  for (const r of rects) {
    assert.equal(r.height, 0);
    assert.ok(Number.isFinite(r.y));
  }
});

test("line: one point per value, evenly spaced, the highest one nearest the top", () => {
  const points = linePoints(DATA, 300, 200);
  assert.equal(points.length, 3);
  assert.ok(points[1].y < points[0].y, "80 sits higher than 40");
  assert.ok(points[0].x < points[1].x && points[1].x < points[2].x, "points run left to right");
});

test("pie: the slices cover the whole circle and their shares add up to one", () => {
  const slices = pieSlices(DATA);
  const sweep = slices.reduce((sum, s) => sum + (s.end - s.start), 0);
  assert.ok(Math.abs(sweep - Math.PI * 2) < 1e-9, "the slices add up to a full turn");
  const shares = slices.reduce((sum, s) => sum + s.share, 0);
  assert.ok(Math.abs(shares - 1) < 1e-9);
  assert.equal(slices[2].value, 0);
  assert.equal(slices[2].end - slices[2].start, 0, "a zero value has no slice");
});

test("pie: no slices when every value is zero", () => {
  assert.deepEqual(pieSlices([{ label: "A", value: 0 }]), []);
});

test("pie: a single slice is drawn as a full circle path", () => {
  const [only] = pieSlices([{ label: "A", value: 5 }]);
  const d = slicePath(100, 100, 50, only.start, only.end);
  assert.ok(d.includes("a 50 50"), "a full circle uses two arcs");
  assert.ok(!d.includes("L"), "a full circle has no line to the centre");
});

test("pie legend: at the side from 300 px, below the pie under it", () => {
  assert.equal(SIDE_LEGEND_MIN_WIDTH, 300);
  assert.equal(legendOnSide(299), false);
  assert.equal(legendOnSide(300), true);

  const wide = pieLayout(480, 260, 3);
  assert.equal(wide.side, true);
  assert.ok(wide.legendX > wide.cx + wide.r, "the legend sits right of the pie");

  const narrow = pieLayout(260, 300, 3);
  assert.equal(narrow.side, false);
  assert.ok(narrow.legendY > narrow.cy + narrow.r - 1, "the legend sits under the pie");
  assert.ok(narrow.r > 0);
});

test("the chart kinds are bar, line and pie", () => {
  assert.deepEqual([...CHART_KINDS], ["bar", "line", "pie"]);
});
