// Menu in three levels (Default › Organization › You) and the pure `pages` logic (created/removed screens).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { menuState, setMenuChoice, isPageInMenu } = require("../src/core/menuVisibility.ts");
const { parsePages, newPageId, freeIcons } = require("../src/core/createdPages.ts");

const HOME = { path: "/home", hiddenInMenu: true };

test("menuState: the lowest level that has a choice wins, and says which", () => {
  assert.deepEqual(menuState(HOME, {}, {}), { shown: false, by: "default" });
  assert.deepEqual(menuState({ path: "/screen" }, {}, {}), { shown: true, by: "default" });
  // Organization overrides the default.
  assert.deepEqual(menuState(HOME, { "/home": true }, {}), { shown: true, by: "org" });
  assert.deepEqual(menuState({ path: "/screen" }, { "/screen": false }, {}), { shown: false, by: "org" });
  // The person overrides the organization.
  assert.deepEqual(menuState(HOME, { "/home": true }, { "/home": false }), { shown: false, by: "you" });
  assert.deepEqual(menuState({ path: "/screen" }, { "/screen": false }, { "/screen": true }), { shown: true, by: "you" });
});

test("isPageInMenu equals menuState with only the personal choice", () => {
  assert.equal(isPageInMenu(HOME, { "/home": true }), menuState(HOME, {}, { "/home": true }).shown);
  assert.equal(isPageInMenu(HOME, {}), false);
  assert.equal(isPageInMenu({ path: "/screen" }, { "/screen": false }), false);
});

test("setMenuChoice sets a value or removes the path with null (pure)", () => {
  assert.deepEqual(setMenuChoice({ "/a": true }, "/b", false), { "/a": true, "/b": false });
  assert.deepEqual(setMenuChoice({ "/a": true, "/b": false }, "/a", null), { "/b": false });
  assert.deepEqual(setMenuChoice({}, "/a", true), { "/a": true });
});

test("parsePages drops garbage but keeps valid entries, trimming titles", () => {
  assert.deepEqual(parsePages(null), { created: [], removed: [] });
  assert.deepEqual(parsePages("{bad"), { created: [], removed: [] });
  assert.deepEqual(parsePages("[]"), { created: [], removed: [] });
  const raw = JSON.stringify({
    created: [
      { id: "traffic-screen", title: "  Traffic map  ", icon: "traffic" }, // kept, title trimmed
      { id: "traffic-screen", title: "Other", icon: "x" }, // repeated id -> out
      { id: "b", title: "B", icon: "traffic" }, // repeated icon -> out
      { id: "Bad Id", title: "x", icon: "y" }, // bad id -> out
      { id: "c", title: "   ", icon: "z" }, // empty title -> out
      "nope", // not an object -> out
    ],
    removed: ["map", "Bad Id", 5], // only the valid id stays
    extra: true, // unknown key ignored
  });
  const out = parsePages(raw);
  assert.deepEqual(out.created, [{ id: "traffic-screen", title: "Traffic map", icon: "traffic" }]);
  assert.deepEqual(out.removed, ["map"]);
});

test("parsePages caps the lists at 40", () => {
  const many = Array.from({ length: 50 }, (_, i) => ({ id: `p${i}`, title: `P${i}`, icon: `i${i}` }));
  assert.equal(parsePages(JSON.stringify({ created: many })).created.length, 40);
  assert.equal(parsePages(JSON.stringify({ removed: Array.from({ length: 50 }, (_, i) => `p${i}`) })).removed.length, 40);
});

test("newPageId: lowercase, no accents, symbols to \"-\", no repeated or edge \"-\"", () => {
  assert.equal(newPageId("Traffic map", []), "traffic-map");
  assert.equal(newPageId("  Café au lait!  ", []), "cafe-au-lait");
  assert.equal(newPageId("---", []), "screen");
  assert.equal(newPageId("a".repeat(60), []).length, 40);
});

test("newPageId: a taken id gets -2, -3… and stays within 40 characters", () => {
  assert.equal(newPageId("Map", ["map"]), "map-2");
  assert.equal(newPageId("Map", ["map", "map-2"]), "map-3");
  const base = "a".repeat(40);
  const next = newPageId("a".repeat(60), [base]);
  assert.equal(next.length, 40);
  assert.ok(next.endsWith("-2"));
});

test("freeIcons returns the icons nobody uses yet", () => {
  assert.deepEqual(freeIcons(["a", "b", "c"], ["b"]), ["a", "c"]);
  assert.deepEqual(freeIcons(["a"], []), ["a"]);
  assert.deepEqual(freeIcons([], ["a"]), []);
});
