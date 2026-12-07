// i18n: every visible text goes through `t()` with Spanish (default) and English resources.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const src = fs.readFileSync(path.join(root, "src", "i18n.ts"), "utf8");

/** The text of a `{...}` block starting at `start` (index of the opening brace). */
function braceBlock(text, start) {
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === "\\") escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') { inString = true; continue; }
    if (ch === "{") depth++;
    else if (ch === "}") { if (--depth === 0) return text.slice(start, i + 1); }
  }
  throw new Error("unbalanced braces in i18n.ts");
}

/** The `translation: { ... }` object of one language. */
function translationOf(lang) {
  const at = src.indexOf(`${lang}: {`);
  assert.ok(at >= 0, `i18n.ts has the ${lang} language`);
  const langBlock = braceBlock(src, at + lang.length + 2); // after `en: `
  const tAt = langBlock.indexOf("translation: {");
  assert.ok(tAt >= 0, `i18n.ts has the translation block of ${lang}`);
  return braceBlock(langBlock, tAt + "translation: ".length);
}

const required = ["appName", "login", "email", "password", "signIn", "wrongCredentials", "networkError",
  "demoAdmin", "demoUser", "home", "blocks", "signOut", "user"];

for (const lang of ["es", "en"]) {
  test(`the ${lang} resources have all required keys`, () => {
    const block = translationOf(lang);
    for (const key of required) {
      const re = new RegExp(`"${key}"\\s*:\\s*"|${key}\\s*:\\s*"`); // key (quoted or not) followed by a string value
      assert.ok(re.test(block), `i18n.ts ${lang} has ${key}`);
    }
  });
}

test("Spanish is the default language", () => {
  assert.ok(/lng:\s*"es"/.test(src), "i18n.ts defaults to Spanish");
});
