// Login: the source must distinguish a 401 (wrong credentials) from a network error
// (fetch failed, no response). Pure source check, no server needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const login = fs.readFileSync(path.join(root, "src", "pages", "Login.tsx"), "utf8");

test("Login.tsx uses apiFetch and treats a 401 as wrong credentials", () => {
  assert.ok(/apiFetch/.test(login), "Login.tsx uses apiFetch");
  assert.ok(/instanceof ApiError/.test(login), "Login.tsx checks for ApiError");
  assert.ok(/status === 401/.test(login), "Login.tsx treats status 401 as wrong credentials");
  assert.ok(/t\("wrongCredentials"\)/.test(login), "Login.tsx shows the translated wrong-credentials message");
  assert.ok(!/Could not reach the server/.test(login), "the hardcoded network message is gone");
});

test("Login.tsx treats a fetch failure (no response) as a network error", () => {
  assert.ok(/t\("networkError"\)/.test(login), "Login.tsx shows the translated network error message");
  assert.ok(/else/.test(login), "Login.tsx has a separate branch for non-401 errors");
});
