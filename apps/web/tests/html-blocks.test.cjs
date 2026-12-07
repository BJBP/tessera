// HTML blocks: the panel's rules (pure core), the frame's sandbox, the Creator for administrators only, and
// agreement with the server (sources and size limit).
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const core = require("../src/core/htmlBlocks.ts");

const root = path.resolve(process.cwd());
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");
const page = (head) => `<!doctype html><html><head>${head}</head><body>x</body></html>`;

test("the frame sandbox allows scripts and never the same origin", () => {
  assert.equal(core.FRAME_SANDBOX, "allow-scripts");
  for (const file of ["src/core/htmlBlocks.ts", "src/htmlBlocks/HtmlBlockFrame.tsx", "src/htmlBlocks/api.ts", "src/pages/Creator.tsx"]) {
    assert.ok(!read(file).includes("allow-same-origin"), `${file} does not grant the same origin`);
  }
  assert.match(read("src/htmlBlocks/HtmlBlockFrame.tsx"), /sandbox=\{FRAME_SANDBOX\}/);
});

test("the frame policy blocks connections out and inline images from other places", () => {
  assert.match(core.FRAME_CSP, /default-src 'none'/);
  assert.ok(!/connect-src|default-src [^;]*\*/.test(core.FRAME_CSP));
  const frame = core.buildFrame(page(""));
  assert.ok(frame.startsWith('<!doctype html><meta http-equiv="Content-Security-Policy"'), "the policy comes after the doctype");
  assert.ok(frame.endsWith("<html><head></head><body>x</body></html>"), "the block keeps its own HTML");
  assert.ok(core.buildFrame("<p>x</p>").startsWith('<meta http-equiv="Content-Security-Policy"'));
});

test("declaredReads reads the tessera-reads tag in any attribute order and with any separator", () => {
  assert.deepEqual(core.declaredReads(page('<meta name="tessera-reads" content="samples,notes">')), ["samples", "notes"]);
  assert.deepEqual(core.declaredReads(page("<meta content='notes samples' name='tessera-reads'>")), ["notes", "samples"]);
  assert.deepEqual(core.declaredReads(page('<META NAME="Tessera-Reads" CONTENT="notes">')), ["notes"]);
  assert.deepEqual(core.declaredReads(page('<meta charset="utf-8">')), []);
});

test("parseRequest accepts only the read message", () => {
  assert.deepEqual(core.parseRequest({ type: "tessera:read", source: "samples", id: 1 }), { id: 1, source: "samples" });
  assert.deepEqual(core.parseRequest({ type: "tessera:read", source: "notes", id: "a-1" }), { id: "a-1", source: "notes" });
  assert.equal(core.parseRequest({ type: "other", source: "notes", id: 1 }), null);
  assert.equal(core.parseRequest({ type: "tessera:read", source: "notes" }), null);
  assert.equal(core.parseRequest({ type: "tessera:read", source: "x".repeat(21), id: 1 }), null);
  assert.equal(core.parseRequest({ type: "tessera:read", source: "notes", id: NaN }), null);
  assert.equal(core.parseRequest("tessera:read"), null);
  assert.equal(core.parseRequest(null), null);
});

test("checkRequest answers only sources that are readable and declared by the block", () => {
  assert.equal(core.checkRequest({ id: 1, source: "notes" }, ["notes"]), null);
  assert.equal(core.checkRequest({ id: 1, source: "samples" }, ["notes"]), "not_declared");
  assert.equal(core.checkRequest({ id: 1, source: "devices" }, ["devices"]), "unknown_source");
});

test("admitRequest allows 60 requests a minute and frees the window after a minute", () => {
  const hits = [];
  let admitted = 0;
  for (let i = 0; i < 61; i++) if (core.admitRequest(hits, 1000 + i)) admitted++;
  assert.equal(admitted, 60);
  assert.equal(core.admitRequest(hits, 1000 + 59_999), false, "still inside the first minute");
  assert.equal(core.admitRequest(hits, 1000 + 60_000), true, "the first request has left the window");
});

test("the example block declares only samples and stays within the size limit", () => {
  assert.deepEqual(core.declaredReads(core.EXAMPLE_BLOCK), ["samples"]);
  assert.ok(Buffer.byteLength(core.EXAMPLE_BLOCK, "utf8") <= core.MAX_BLOCK_BYTES);
  assert.ok(core.EXAMPLE_BLOCK.includes('"tessera:read"'), "the example asks for data with the request message");
});

test("the example block maps m1 to m7 to month names and reads in light and dark", () => {
  const html = core.EXAMPLE_BLOCK;
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script), "the script of the example parses");
  const map = html.match(/var MONTHS = \{([^}]*)\}/);
  assert.ok(map, "the example has a month map");
  assert.deepEqual([...map[1].matchAll(/(m\d):/g)].map((m) => m[1]), ["m1", "m2", "m3", "m4", "m5", "m6", "m7"]);
  assert.ok(/background:\s*transparent/.test(html), "the background is transparent");
  assert.ok(/color:\s*CanvasText/.test(html) && /color-scheme:\s*light dark/.test(html), "the text follows the scheme");
  assert.ok(!/color:\s*#(?:[0-9a-f]{3}){1,2}\b/i.test(html.replace(/#38bdf8/gi, "")), "no fixed text color");
});

test("the panel and the server list the same readable sources and size limit", () => {
  const py = read("..", "server", "html_block_rules.py");
  const sources = py.match(/READABLE_SOURCES = \(([^)]*)\)/);
  assert.ok(sources, "the server declares READABLE_SOURCES");
  assert.deepEqual([...sources[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1]), [...core.READABLE_SOURCES]);
  assert.ok(py.includes("MAX_BYTES = 64 * 1024"), "the server keeps the 64 KB limit");
  assert.equal(core.MAX_BLOCK_BYTES, 64 * 1024);
});

test("the Creator is a route for everyone, its menu entry and its content are for administrators only", () => {
  assert.match(read("src/App.tsx"), /<Route path="creator" element=\{<Creator \/>\} \/>/);
  assert.match(read("src/components/Shell.tsx"), /user\.role === "admin"[\s\S]*to="\/creator"/);
  assert.match(read("src/pages/Creator.tsx"), /user\?\.role !== "admin"/);
});

test("Home offers the HTML blocks under «My blocks» with the html tag and their own sources", () => {
  const home = read("src/pages/Home.tsx");
  assert.match(home, /id: `html:\$\{b\.id\}`/);
  assert.match(home, /format: "html"/);
  assert.match(home, /mine: true/);
  assert.match(home, /t\("html_blocks\.group"\)/);
  assert.match(read("src/htmlBlocks/api.ts"), /"\/api\/html-blocks"/);
});
