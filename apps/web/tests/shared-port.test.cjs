// The shared state port: GET/PUT /api/ui/state; a stale revision (409) and a
// value the server refuses (422) are rejected so the sync can react.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const { sharedPort } = require("../src/sharedPort.ts");

const shell = fs.readFileSync(path.join(root, "src", "components", "Shell.tsx"), "utf8");
const blockScreen = fs.readFileSync(path.join(root, "src", "core", "ui", "BlockScreen.tsx"), "utf8");
const home = fs.readFileSync(path.join(root, "src", "pages", "Home.tsx"), "utf8");

/** A minimal fetch stand-in: records the calls and answers with one response object. */
function fetchStandIn() {
  const calls = [];
  let answer;
  const fetch = async (path, init) => {
    calls.push({ path: String(path), method: init && init.method, body: init && init.body });
    return answer;
  };
  return { fetch, calls, set: (response) => { answer = response; calls.length = 0; } };
}

const originalFetch = globalThis.fetch;
// node --test has no localStorage; apiFetch reads the token from it.
globalThis.localStorage = { getItem: () => null };

test("sharedPort.load GETs /api/ui/state and returns items and can_edit", async () => {
  const standIn = fetchStandIn();
  globalThis.fetch = standIn.fetch;
  try {
    standIn.set({
      ok: true, status: 200,
      text: async () => "{}",
      json: async () => ({ items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true }),
    });
    const state = await sharedPort.load();
    assert.deepEqual(standIn.calls, [{ path: "/api/ui/state", method: undefined, body: undefined }]);
    assert.deepEqual(state, { items: { modules: { value: '{"notes":true}', revision: 3 } }, can_edit: true });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sharedPort.save PUTs the value with its revision and resolves with the new revision", async () => {
  const standIn = fetchStandIn();
  globalThis.fetch = standIn.fetch;
  try {
    standIn.set({
      ok: true, status: 200,
      text: async () => "{}",
      json: async () => ({ value: "{}", revision: 5 }),
    });
    const revision = await sharedPort.save("modules", '{"notes":true}', 4);
    assert.equal(revision, 5);
    assert.deepEqual(standIn.calls, [{
      path: "/api/ui/state/modules",
      method: "PUT",
      body: JSON.stringify({ value: '{"notes":true}', revision: 4 }),
    }]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("a 409 is rejected as { status: 409 }", async () => {
  const standIn = fetchStandIn();
  globalThis.fetch = standIn.fetch;
  try {
    standIn.set({ ok: false, status: 409, text: async () => "{}", json: async () => ({}) });
    let error;
    try {
      await sharedPort.save("modules", "{}", 1);
      assert.fail("expected a 409 rejection");
    } catch (e) {
      error = e;
    }
    assert.equal(error.status, 409);
    assert.equal(standIn.calls[0].method, "PUT");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("a 422 is rejected as { status: 422, detail }", async () => {
  const standIn = fetchStandIn();
  globalThis.fetch = standIn.fetch;
  try {
    const body = JSON.stringify({ detail: "La configuraci\u00f3n no es JSON v\u00e1lido." });
    standIn.set({ ok: false, status: 422, text: async () => body, json: async () => JSON.parse(body) });
    let error;
    try {
      await sharedPort.save("options:hello", "nope", 0);
      assert.fail("expected a 422 rejection");
    } catch (e) {
      error = e;
    }
    assert.equal(error.status, 422);
    assert.equal(error.detail.message, "La configuraci\u00f3n no es JSON v\u00e1lido.");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("the organization save button is rendered only when the user can edit it", () => {
  assert.ok(/s\.shared\.canEdit/.test(blockScreen), "BlockScreen reads shared.canEdit from the store");
  assert.ok(/onSaveOrg && canEdit/.test(blockScreen), "the «save for the organization» button depends on canEdit");
  assert.ok(/saveOrgScreen\(/.test(home), "Home asks the store to save the organization's screen");
});

test("the shell opens the side menu as a panel on narrow screens", () => {
  assert.ok(/☰/.test(shell), "Shell.tsx shows the hamburger button on narrow screens");
  assert.ok(/aria-expanded=\{menuOpen\}/.test(shell), "Shell.tsx exposes aria-expanded on the toggle");
  assert.ok(/aria-label=\{t\("menu"\)\}/.test(shell), "Shell.tsx labels the toggle");
  assert.ok(/event\.key === "Escape"/.test(shell), "Shell.tsx closes the menu with Escape");
  assert.ok(/fixed inset-y-0/.test(shell), "Shell.tsx opens the menu as a panel");
  assert.ok(/hidden md:flex/.test(shell), "the side bar is visible on wide screens by default");
  assert.ok(/onClick=\{closeMenu\}/.test(shell), "choosing a menu item closes the panel");
});

test('Home passes the organization arrangement (from the store) to its block screen', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../src/pages/Home.tsx'), 'utf8');
  assert.match(src, /s\.screens\['home'\]/);
  assert.match(src, /org=\{org\}/);
});
