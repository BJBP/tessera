// Menu visibility: a page's default (hiddenInMenu) and the person's choice in Settings › Modules.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { isPageInMenu, parseMenuChoices } = require("../src/core/menuVisibility.ts");

test("a page shows unless it declares hiddenInMenu", () => {
  assert.equal(isPageInMenu({ path: "/home" }, {}), true);
  assert.equal(isPageInMenu({ path: "/settings", hiddenInMenu: true }, {}), false);
});

test("the person's choice wins over the default, both ways", () => {
  assert.equal(isPageInMenu({ path: "/settings", hiddenInMenu: true }, { "/settings": true }), true);
  assert.equal(isPageInMenu({ path: "/home" }, { "/home": false }), false);
  assert.equal(isPageInMenu({ path: "/home" }, { "/other": false }), true, "a choice for another page does not apply");
});

test("stored choices: invalid text or values are ignored", () => {
  assert.deepEqual(parseMenuChoices(null), {});
  assert.deepEqual(parseMenuChoices("{not json"), {});
  assert.deepEqual(parseMenuChoices("[true]"), {});
  assert.deepEqual(parseMenuChoices('{"/a":false,"/b":"yes","/c":true}'), { "/a": false, "/c": true });
});
