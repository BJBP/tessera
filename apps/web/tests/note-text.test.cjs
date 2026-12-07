// Notes: the text rules match the server (1 to 2000 characters), and blank text is never saved.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { noteProblem, NOTE_MAX_LENGTH } = require("../src/modules/notes/noteText.ts");

test("the limit is 2000 characters", () => {
  assert.equal(NOTE_MAX_LENGTH, 2000);
});

test("empty and blank text is refused", () => {
  assert.equal(noteProblem(""), "empty");
  assert.equal(noteProblem("   \n\t "), "empty");
});

test("text from 1 to 2000 characters is accepted", () => {
  assert.equal(noteProblem("a"), null);
  assert.equal(noteProblem("x".repeat(2000)), null);
});

test("text over 2000 characters is refused", () => {
  assert.equal(noteProblem("x".repeat(2001)), "too_long");
});
