// No leftovers from the project the core was copied from: src/ must not mention its product, its city,
// its cameras, its maps (block ids like `map.*`), nor `uv360:` keys. Spanish comments are only allowed
// in the translation file (src/i18n.ts).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const src = path.join(root, "src");
const banned = ["uv360", "UrbanVisor", "Trujillo", "camera", "map.", "chat", "aiPlan", "Monitor"];
const spanishCommentWords = [/ que /, / los /, / del /];

function collectFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectFiles(full, files);
    else if (entry.isFile()) files.push(full);
  }
  return files;
}

test("no banned substrings in src/ (except the translations file)", () => {
  const files = collectFiles(src);
  assert.ok(files.length > 0, "src contains files");
  for (const file of files) {
    const relative = path.relative(src, file);
    if (relative === "i18n.ts") continue;
    const content = fs.readFileSync(file, "utf8");
    for (const b of banned) {
      assert.ok(!content.includes(b), `${relative} contains "${b}"`);
    }
  }
});

test("no frequent Spanish words in comments in src/ (except the translations file)", () => {
  const files = collectFiles(src);
  for (const file of files) {
    const relative = path.relative(src, file);
    if (relative === "i18n.ts") continue;
    const content = fs.readFileSync(file, "utf8");
    // Strip string literals and regex literals so words inside them are not flagged as comments.
    const withoutStrings = content.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g, "");
    // Keep only comment text: line comments and block comments.
    const comments = (withoutStrings.match(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g) || []).join("\n");
    for (const re of spanishCommentWords) {
      assert.ok(!re.test(comments), `${relative} has a Spanish comment word: ${re}`);
    }
  }
});
