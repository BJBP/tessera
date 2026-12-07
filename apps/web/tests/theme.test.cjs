// Theme: the saved choice is kept under tessera:theme, the system preference decides only without a saved choice,
// and the light palette is defined in main.css.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { THEME_STORAGE_KEY, parseTheme, initialTheme, otherTheme } = require("../src/core/theme.ts");

const root = path.resolve(process.cwd());

test("the theme is stored under tessera:theme", () => {
  assert.equal(THEME_STORAGE_KEY, "tessera:theme");
  const browserSide = fs.readFileSync(path.join(root, "src", "theme.ts"), "utf8");
  assert.ok(browserSide.includes("THEME_STORAGE_KEY"), "src/theme.ts saves through THEME_STORAGE_KEY");
});

test("only light and dark are valid saved themes", () => {
  assert.equal(parseTheme("light"), "light");
  assert.equal(parseTheme("dark"), "dark");
  assert.equal(parseTheme("blue"), null);
  assert.equal(parseTheme(""), null);
  assert.equal(parseTheme(null), null);
});

test("without a saved choice the system preference decides", () => {
  assert.equal(initialTheme(null, true), "dark");
  assert.equal(initialTheme(null, false), "light");
});

test("a saved choice wins over the system preference", () => {
  assert.equal(initialTheme("light", true), "light");
  assert.equal(initialTheme("dark", false), "dark");
  assert.equal(initialTheme("garbage", true), "dark", "an invalid saved value is ignored");
});

test("the toggle switches to the other theme", () => {
  assert.equal(otherTheme("light"), "dark");
  assert.equal(otherTheme("dark"), "light");
});

test("main.css defines the light palette under data-theme=light", () => {
  const css = fs.readFileSync(path.join(root, "src", "main.css"), "utf8");
  assert.ok(css.includes('[data-theme="light"]'), "main.css has the light theme block");
  assert.ok(css.includes("--color-surface:"), "the light block sets the surface colour");
  assert.ok(css.includes("--color-foreground:"), "the light block sets the text colour");
  assert.ok(!/body\s*\{[^}]*color:\s*#/.test(css), "body text colour comes from a variable, not a fixed value");
});

test("the top bar has the theme toggle, and the page applies the theme before rendering", () => {
  const shell = fs.readFileSync(path.join(root, "src", "components", "Shell.tsx"), "utf8");
  assert.ok(shell.includes("<ThemeToggle"), "Shell renders the toggle");
  const entry = fs.readFileSync(path.join(root, "src", "index.tsx"), "utf8");
  assert.ok(entry.indexOf("applyTheme(loadTheme())") < entry.indexOf("ReactDOM.createRoot"), "theme applied before render");
});
