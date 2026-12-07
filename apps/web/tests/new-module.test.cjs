// scripts/new-module.sh: creates a module from the template. Each test runs the script on a temporary copy of the
// files it edits (index.ts and the translations), never on the repository.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const repo = path.resolve(process.cwd(), "..", "..");
const SCRIPT = "scripts/new-module.sh";

/** A temporary copy with the script and the three files it edits. */
function sandbox() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tessera-new-module-"));
  for (const rel of [SCRIPT, "apps/web/src/modules/index.ts", "apps/web/src/locales/es.json", "apps/web/src/locales/en.json"]) {
    const to = path.join(dir, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(path.join(repo, rel), to);
  }
  fs.chmodSync(path.join(dir, SCRIPT), 0o755);
  return dir;
}

function run(dir, args) {
  return spawnSync("bash", [path.join(dir, SCRIPT), ...args], { cwd: dir, encoding: "utf8" });
}

const read = (dir, rel) => fs.readFileSync(path.join(dir, rel), "utf8");
const json = (dir, rel) => JSON.parse(read(dir, rel));
const count = (text, needle) => text.split(needle).length - 1;

test("the script is executable and has --help, which exits 0", () => {
  const mode = fs.statSync(path.join(repo, SCRIPT)).mode;
  assert.ok(mode & 0o111, "new-module.sh has the execute bit");
  const dir = sandbox();
  try {
    const help = run(dir, ["--help"]);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage: scripts\/new-module\.sh <id>/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("creates the module files, adds it to MODULES and to both translations", () => {
  const dir = sandbox();
  try {
    const made = run(dir, ["stock"]);
    assert.equal(made.status, 0, made.stderr + made.stdout);

    const module = json(dir, "modules/stock/module.json");
    assert.equal(module.id, "stock");
    assert.equal(module.kind, "blocks");
    assert.equal(module.version, "0.1.0");
    assert.equal(module.category, "operation");
    assert.equal(module.enabledByDefault, true);

    const manifest = read(dir, "apps/web/src/modules/stock/manifest.ts");
    assert.ok(manifest.includes("export const stock: ModuleManifest"), "the manifest exports stock");
    assert.ok(manifest.includes("id: 'stock.main'"), "the manifest declares the stock.main block");
    assert.ok(manifest.includes("import StockBlock from './StockBlock';"), "the manifest imports its block");
    const block = read(dir, "apps/web/src/modules/stock/StockBlock.tsx");
    assert.ok(block.includes("t('stock.blocks.main.text')"), "the block shows a translated text");

    const index = read(dir, "apps/web/src/modules/index.ts");
    assert.equal(count(index, "from './stock/manifest'"), 1, "one import of the new module");
    assert.match(index, /export const MODULES: ModuleManifest\[\] = \[hello, clock, chart, image, notes, stock\];/);

    for (const lang of ["es", "en"]) {
      const locale = json(dir, `apps/web/src/locales/${lang}.json`);
      assert.equal(locale.stock.name, "Stock", `${lang} has the module name`);
      assert.ok(locale.stock.blocks.main.title, `${lang} has the block title`);
      assert.ok(locale.stock.blocks.main.text, `${lang} has the block text`);
      assert.ok(locale.hello, `${lang} keeps the existing keys`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a hyphenated id gets a camelCase export and its own folder", () => {
  const dir = sandbox();
  try {
    const made = run(dir, ["my-module"]);
    assert.equal(made.status, 0, made.stderr + made.stdout);
    assert.ok(fs.existsSync(path.join(dir, "apps/web/src/modules/my-module/MyModuleBlock.tsx")));
    const manifest = read(dir, "apps/web/src/modules/my-module/manifest.ts");
    assert.ok(manifest.includes("export const myModule: ModuleManifest"));
    assert.ok(manifest.includes("id: 'my-module'"));
    assert.equal(json(dir, "apps/web/src/locales/en.json")["my-module"].name, "My module");
    assert.match(read(dir, "apps/web/src/modules/index.ts"), /, myModule\];/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a second run with the same id fails and changes nothing", () => {
  const dir = sandbox();
  try {
    assert.equal(run(dir, ["stock"]).status, 0);
    const before = read(dir, "apps/web/src/modules/index.ts");
    const esBefore = read(dir, "apps/web/src/locales/es.json");
    const again = run(dir, ["stock"]);
    assert.equal(again.status, 1);
    assert.match(again.stderr, /already exists/);
    assert.equal(read(dir, "apps/web/src/modules/index.ts"), before);
    assert.equal(read(dir, "apps/web/src/locales/es.json"), esBefore);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the edits are idempotent: an id already imported is not imported twice", () => {
  const dir = sandbox();
  try {
    const indexPath = path.join(dir, "apps/web/src/modules/index.ts");
    const source = fs.readFileSync(indexPath, "utf8");
    // Simulates a run that stopped after the import but before the list changed.
    fs.writeFileSync(indexPath, source.replace("import { notes } from './notes/manifest';",
      "import { notes } from './notes/manifest';\nimport { stock } from './stock/manifest';"));
    const made = run(dir, ["stock"]);
    assert.equal(made.status, 0, made.stderr + made.stdout);
    const index = read(dir, "apps/web/src/modules/index.ts");
    assert.equal(count(index, "from './stock/manifest'"), 1, "one import");
    assert.equal(count(index, ", stock]"), 1, "one entry in MODULES");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("bad ids are refused before anything is written", () => {
  const bad = ["Stock", "a", "1abc", "my_module", "x".repeat(32), "stock/../x", "class"];
  for (const id of bad) {
    const dir = sandbox();
    try {
      const result = run(dir, [id]);
      assert.equal(result.status, 2, `${id} is refused`);
      assert.equal(fs.existsSync(path.join(dir, "modules")), false, `${id} writes nothing`);
      assert.equal(fs.existsSync(path.join(dir, "apps/web/src/modules", id)), false, `${id} writes nothing`);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("wrong arguments are refused", () => {
  const dir = sandbox();
  try {
    assert.equal(run(dir, []).status, 2);
    assert.equal(run(dir, ["stock", "extra"]).status, 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the repository itself has no leftovers of the test ids", () => {
  for (const id of ["stock", "my-module"]) {
    assert.equal(fs.existsSync(path.join(repo, "modules", id)), false, `modules/${id} is not in the repository`);
  }
});
