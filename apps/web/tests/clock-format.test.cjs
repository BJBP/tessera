// Clock: formatTime shows 24 h or 12 h for a time zone, and an unknown zone falls back instead of throwing.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { formatTime, CLOCK_TIME_ZONES } = require("../src/modules/clock/format.ts");

// 15:04:05 UTC on 7 December 2026.
const NOON_ISH = new Date(Date.UTC(2026, 11, 7, 15, 4, 5));
// Node's ICU puts a narrow no-break space before AM/PM; normalise spaces before comparing.
const clean = (text) => text.replace(/\s+/g, " ");

test("24 hours shows 00-23", () => {
  assert.equal(clean(formatTime(NOON_ISH, "24h", "UTC", "en-US")), "15:04:05");
});

test("12 hours shows AM/PM", () => {
  assert.equal(clean(formatTime(NOON_ISH, "12h", "UTC", "en-US")), "3:04:05 PM");
  const morning = new Date(Date.UTC(2026, 11, 7, 0, 30, 0));
  assert.equal(clean(formatTime(morning, "12h", "UTC", "en-US")), "12:30:00 AM");
});

test("the time zone changes the hour", () => {
  // America/Lima is UTC-5 all year.
  assert.equal(clean(formatTime(NOON_ISH, "24h", "America/Lima", "en-US")), "10:04:05");
  // Europe/Madrid is UTC+1 in winter.
  assert.equal(clean(formatTime(NOON_ISH, "24h", "Europe/Madrid", "en-US")), "16:04:05");
});

test("an empty zone uses the browser's own zone without failing", () => {
  assert.match(formatTime(NOON_ISH, "24h", "", "en-US"), /\d{2}:\d{2}:\d{2}/);
});

test("an unknown zone falls back to the browser's zone instead of throwing", () => {
  assert.match(formatTime(NOON_ISH, "24h", "Mars/Olympus", "en-US"), /\d{2}:\d{2}:\d{2}/);
});

test("the zone list starts with the browser's zone and has the five zones", () => {
  assert.equal(CLOCK_TIME_ZONES[0].value, "");
  assert.deepEqual(
    CLOCK_TIME_ZONES.map((z) => z.value),
    ["", "UTC", "America/Lima", "America/Mexico_City", "Europe/Madrid"],
  );
});
