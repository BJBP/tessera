const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(process.cwd());
const src = path.join(root, "src");
const packageJsonPath = path.join(root, "package.json");

test("package.json exists and has dev, build, typecheck scripts", () => {
  assert.ok(fs.existsSync(packageJsonPath), "package.json exists");
  const pkg = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
  assert.ok(typeof pkg.scripts.dev === "string", "dev script exists");
  assert.ok(typeof pkg.scripts.build === "string", "build script exists");
  assert.ok(typeof pkg.scripts.typecheck === "string", "typecheck script exists");
});

function collectFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, files);
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

test("no source in src points at localhost: or http:// toward the server", () => {
  const files = collectFiles(src);
  assert.ok(files.length > 0, "src contains files");
  for (const file of files) {
    const content = fs.readFileSync(file, "utf8");
    assert.ok(
      !/localhost:\d+/.test(content),
      `${path.relative(src, file)} contains localhost:`
    );
    assert.ok(
      !/https?:\/\//.test(content),
      `${path.relative(src, file)} contains an absolute http(s) URL`
    );
  }
});

test("src/api.ts exists and exports apiFetch", () => {
  const apiPath = path.join(src, "api.ts");
  assert.ok(fs.existsSync(apiPath), "src/api.ts exists");
  const content = fs.readFileSync(apiPath, "utf8");
  assert.ok(
    /export async function apiFetch/.test(content),
    "api.ts exports apiFetch"
  );
  assert.ok(/getToken/.test(content), "api.ts reads the token");
  assert.ok(/Authorization/.test(content), "api.ts adds the Bearer header");
});

test("Login.tsx uses apiFetch", () => {
  const loginPath = path.join(src, "pages", "Login.tsx");
  assert.ok(fs.existsSync(loginPath), "src/pages/Login.tsx exists");
  const content = fs.readFileSync(loginPath, "utf8");
  assert.ok(/apiFetch/.test(content), "Login.tsx uses apiFetch");
  assert.ok(
    !/https?:\/\//.test(content),
    "Login.tsx does not call an absolute server URL"
  );
});
