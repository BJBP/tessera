// Module registry and example modules: MODULES lists the five, each module.json agrees with its manifest, every
// translation key the modules use exists in es and en, and the screens read the registry (source checks, because
// the manifests import React components).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { moduleKind } = require("../src/core/moduleKind.ts");

const root = path.resolve(process.cwd());
const src = (...parts) => fs.readFileSync(path.join(root, "src", ...parts), "utf8");
const repoModules = path.join(root, "..", "..", "modules");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const IDS = ["hello", "clock", "chart", "image", "notes"];
const EXPECTED_KIND = { hello: "blocks", clock: "blocks", chart: "blocks", image: "blocks", notes: "fixed" };

function flatten(obj, prefix = "", out = new Set()) {
  for (const [key, value] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object") flatten(value, full, out);
    else out.add(full);
  }
  return out;
}

const keysOf = (lang) => flatten(readJson(path.join(root, "src", "locales", `${lang}.json`)));

test("MODULES includes the five example modules, in their order (new modules may follow them)", () => {
  const index = src("modules", "index.ts");
  const list = index.match(/export const MODULES[^=]*=\s*\[([^\]]*)\]/);
  assert.ok(list, "MODULES is an array literal");
  const listed = list[1].split(",").map((s) => s.trim()).filter(Boolean);
  // The examples must all be there and keep their relative order; a module added by scripts/new-module.sh is fine.
  const positions = IDS.map((id) => listed.indexOf(id));
  positions.forEach((pos, i) => assert.ok(pos >= 0, `MODULES lists ${IDS[i]}`));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions, "the examples keep their order");
  for (const id of IDS) {
    assert.ok(index.includes(`from './${id}/manifest'`), `index.ts imports ${id}`);
    assert.ok(src("modules", id, "manifest.ts").includes(`export const ${id}: ModuleManifest`), `${id} manifest is exported`);
  }
  assert.ok(index.includes("export const hasFeature"), "the license check is shared by the screens");
});

test("each manifest has its own id, and the block ids are unique", () => {
  const seen = new Set();
  for (const id of IDS) {
    const manifest = src("modules", id, "manifest.ts");
    assert.ok(new RegExp(`id:\\s*'${id}'`).test(manifest), `${id} manifest has id '${id}'`);
    for (const m of manifest.matchAll(/id:\s*'([a-z]+\.[a-z_]+)'/g)) {
      assert.ok(!seen.has(m[1]), `block id ${m[1]} is unique`);
      seen.add(m[1]);
    }
  }
  assert.deepEqual([...seen].sort(), ["chart.basic", "clock.time", "hello.text", "image.background"]);
});

test("each block declares its options, and the image block can be a background", () => {
  for (const id of ["clock", "chart", "image", "hello"]) {
    const manifest = src("modules", id, "manifest.ts");
    const blocks = [...manifest.matchAll(/id:\s*'([a-z]+\.[a-z_]+)'/g)].length;
    const options = [...manifest.matchAll(/options:/g)].length;
    assert.ok(options >= blocks, `${id}: every block has its options`);
  }
  const image = src("modules", "image", "ImageBlock.tsx");
  assert.ok(image.includes("safeImageUrl"), "the image block uses the safe address");
  assert.ok(image.includes("h-full") && image.includes("w-full"), "the image fills the background it is given");
  assert.ok(src("modules", "image", "manifest.ts").includes("'image.background'"));
});

test("each module.json agrees with its manifest and with its class (kind)", () => {
  for (const id of IDS) {
    const meta = readJson(path.join(repoModules, id, "module.json"));
    const manifest = src("modules", id, "manifest.ts");
    assert.equal(meta.id, id);
    const version = manifest.match(/version:\s*'([^']+)'/);
    assert.equal(meta.version, version[1], `${id}: same version`);
    const category = manifest.match(/category:\s*'([^']+)'/);
    assert.equal(meta.category, category[1], `${id}: same category`);
    const derived = moduleKind({
      category: category[1],
      screenBlocks: /screenBlocks:/.test(manifest) ? [{}] : [],
      pages: /pages:/.test(manifest) ? [{}] : [],
    });
    assert.equal(meta.kind, derived, `${id}: module.json kind matches the manifest`);
    assert.equal(meta.kind, EXPECTED_KIND[id]);
    assert.ok(meta.name && meta.description, `${id}: has a name and a description`);
  }
});

test("every translation key the example modules and the theme toggle use exists in es and en", () => {
  const es = keysOf("es");
  const en = keysOf("en");
  const files = [
    ...IDS.map((id) => path.join("modules", id, "manifest.ts")),
    ...IDS.flatMap((id) => fs.readdirSync(path.join(root, "src", "modules", id))
      .filter((f) => /\.(tsx?)$/.test(f)).map((f) => path.join("modules", id, f))),
    path.join("components", "ThemeToggle.tsx"),
  ];
  const used = new Set();
  const pattern = /(?:\bt\(\s*|\b(?:title|name|description|label|help|keywords|alt)\s*:\s*)['"`]((?:hello|clock|chart|image|notes|theme)\.[a-zA-Z_][\w.]*)['"`]/g;
  for (const file of files) {
    for (const m of src(file).matchAll(pattern)) used.add(m[1]);
  }
  assert.ok(used.size > 40, `found the keys (${used.size})`);
  for (const key of used) {
    assert.ok(es.has(key), `es.json has ${key}`);
    assert.ok(en.has(key), `en.json has ${key}`);
  }
});

test("Home offers the blocks of every usable module, not only hello", () => {
  const home = src("pages", "Home.tsx");
  assert.ok(home.includes("MODULES"), "Home reads the registry");
  assert.ok(home.includes("isUsable(statuses[m.id])"), "Home keeps the usable modules only");
  assert.ok(!home.includes("hello"), "Home no longer names one module");
});

test("Settings › Modules and the menu come from the registry", () => {
  assert.ok(src("pages", "ModulesSettings.tsx").includes("hasFeature"));
  const shell = src("components", "Shell.tsx");
  assert.ok(shell.includes("modulePages(MODULES"), "the menu lists the module pages");
  assert.ok(src("App.tsx").includes("modulePages(MODULES"), "the routes come from the module pages");
});

test("the notes page is a fixed page at /notes, with the server routes it needs", () => {
  const notes = src("modules", "notes", "manifest.ts");
  assert.ok(notes.includes("path: '/notes'"));
  assert.ok(!notes.includes("screenBlocks"), "notes brings no block");
  const api = src("modules", "notes", "notesApi.ts");
  for (const route of ["/api/notes", "/api/notes/${id}"]) assert.ok(api.includes(route), `API uses ${route}`);
});

test("the sample background SVG ships with the panel", () => {
  assert.ok(fs.existsSync(path.join(root, "public", "sample-background.svg")));
});
