// Every translation key the panel uses exists in es and en. The keys come from the source: the t('…') calls, the
// quoted keys of the block_ui, html_blocks and creator namespaces, and two templates expanded here: the nine anchors
// (`block_ui.screen.anchor_${a}`) and the months of the chart (`chart.months.${…}`, m1 to m7).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { ANCHORS } = require("../src/core/screenBackground.ts");

const root = path.resolve(process.cwd());
const srcDir = path.join(root, "src");
const MONTHS = ["m1", "m2", "m3", "m4", "m5", "m6", "m7"];

/** Every .ts and .tsx file under src/, except the translation files (they hold the keys, not uses). */
function sourceFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "locales") sourceFiles(full, out);
    } else if (/\.tsx?$/.test(entry.name) && entry.name !== "i18n.ts") {
      out.push(full);
    }
  }
  return out;
}

/** The dotted key of every leaf of a translation object. */
function flatten(obj, prefix = "", out = new Set()) {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flatten(value, full, out);
    else out.add(full);
  }
  return out;
}

/** The top-level keys written inline in src/i18n.ts (login, appName…), for one language. */
function inlineKeys(lang) {
  const text = fs.readFileSync(path.join(srcDir, "i18n.ts"), "utf8");
  const start = text.indexOf(`  ${lang}: {`);
  // English comes first in src/i18n.ts, so its part ends where the Spanish one starts.
  const end = lang === "en" ? text.indexOf("\n  es: {") : text.length;
  const block = text.slice(start, end);
  return [...block.matchAll(/^\s{6}(\w+):\s*"/gm)].map((m) => m[1]);
}

const resources = {};
for (const lang of ["es", "en"]) {
  const json = flatten(JSON.parse(fs.readFileSync(path.join(srcDir, "locales", `${lang}.json`), "utf8")));
  resources[lang] = new Set([...json, ...inlineKeys(lang)]);
}

const T_CALL = /\bt\(\s*(['"`])([^'"`]+)\1/g;
const QUOTED = /(['"`])((?:block_ui|html_blocks|creator|chart\.months)\.[A-Za-z0-9_.${}-]+)\1/g;
const TEMPLATES = {
  "block_ui.screen.anchor_${a}": ANCHORS.map((a) => `block_ui.screen.anchor_${a}`),
  "chart.months.${p.label}": MONTHS.map((m) => `chart.months.${m}`),
};

/** The keys the source uses. A template key that is not in TEMPLATES is left out: it comes from a fixed list. */
function usedKeys() {
  const keys = new Map();
  const add = (key, file) => {
    const expanded = key.includes("${") ? TEMPLATES[key] ?? [] : [key];
    for (const k of expanded) if (!keys.has(k)) keys.set(k, path.relative(root, file));
  };
  for (const file of sourceFiles(srcDir)) {
    const text = fs.readFileSync(file, "utf8");
    for (const m of text.matchAll(T_CALL)) add(m[2], file);
    for (const m of text.matchAll(QUOTED)) add(m[2], file);
  }
  return keys;
}

const keys = usedKeys();

test("the scan finds the keys of the phase 4 and phase 5 fixes", () => {
  for (const key of [
    "block_ui.screen.block_title",
    "block_ui.screen.move",
    "block_ui.modules.also_delete",
    "block_ui.screen.anchor_tl",
    "block_ui.screen.anchor_br",
    "chart.months.m1",
    "html_blocks.group",
    "creator.save",
  ]) {
    assert.ok(keys.has(key), `the scan finds ${key}`);
  }
  assert.equal(ANCHORS.length, 9, "the nine anchors");
  assert.ok(keys.size > 100, `the scan finds many keys (${keys.size})`);
});

for (const lang of ["es", "en"]) {
  test(`every key used in src/ exists in ${lang}`, () => {
    const missing = [...keys.entries()]
      .filter(([key]) => !resources[lang].has(key))
      .map(([key, file]) => `${key} (${file})`);
    assert.deepEqual(missing, [], `keys missing in ${lang}`);
  });
}

test("the nine anchors and the seven months have a name in both languages", () => {
  for (const lang of ["es", "en"]) {
    for (const a of ANCHORS) assert.ok(resources[lang].has(`block_ui.screen.anchor_${a}`), `${lang} anchor ${a}`);
    for (const m of MONTHS) assert.ok(resources[lang].has(`chart.months.${m}`), `${lang} month ${m}`);
  }
});
