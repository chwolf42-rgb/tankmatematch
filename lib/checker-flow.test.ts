import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const picker = readFileSync(new URL("../components/SpeciesPicker.tsx", import.meta.url), "utf8");
const checker = readFileSync(new URL("../components/Checker.tsx", import.meta.url), "utf8");
const actions = readFileSync(new URL("../components/TankActions.tsx", import.meta.url), "utf8");

test("the checker walks through add, size, and save", () => {
  assert.match(picker, /1\. Add fish/);
  assert.match(picker, /How to build a tank: add fish, pick a size, then save\./);
  assert.match(picker, /Tap a starter tank or search to add fish/);
  assert.match(picker, /Load: \{choice\.label\}/);
  assert.match(picker, /aria-pressed=\{pressed\}/);
  assert.match(checker, /2\. Pick tank size/);
  assert.match(checker, /3\. See result \/ Save tank/);
  assert.match(actions, /Save this tank/);
  assert.match(actions, /BROWSER_ONLY_NOTICE/);
  assert.match(actions, /Saved "\$\{record\.name\}" in this browser\./);
});

test("search rows, chips, and remove controls say what a tap does", () => {
  assert.match(picker, /\+ Add/);
  assert.match(picker, /Type another common or scientific name, or tap a starter tank\./);
  assert.match(picker, /aria-label=\{`Remove \$\{animal\.commonName\}`\}/);
  assert.match(picker, /Tap a name to jump to its result/);
  assert.match(picker, /min-h-11/);
  assert.match(checker, /pair-reason-/);
  assert.match(checker, /id="checker-result"/);
});
