// Phone menu: the open panel has a visible ✕ (the header's ☰/✕ sits under the panel), and the label comes from
// the translations in both languages.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const shell = fs.readFileSync(path.join(root, "src", "components", "Shell.tsx"), "utf8");

test("the open phone menu shows a ✕ that closes it", () => {
  const close = shell.match(/device === "mobile" && \(\s*\/\/[^\n]*\n\s*<div className="flex justify-end[\s\S]*?<\/div>\s*\)\}/);
  assert.ok(close, "the panel renders a close row on phones, before the navigation");
  assert.ok(close[0].includes('aria-label={t("common.close")}'), "the button has a translated label");
  assert.ok(close[0].includes("onClick={closeMenu}"), "the button closes the menu");
  assert.ok(close[0].includes("✕"), "the button shows ✕");
  assert.ok(shell.indexOf("justify-end px-4 pt-3") < shell.indexOf('<nav className="p-4 space-y-2">'), "the ✕ comes before the links");
});

test("the close label exists in es and en", () => {
  for (const lang of ["es", "en"]) {
    const data = JSON.parse(fs.readFileSync(path.join(root, "src", "locales", `${lang}.json`), "utf8"));
    assert.equal(typeof data.common.close, "string", `${lang} has common.close`);
  }
});
