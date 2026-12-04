// Tests for bitcoin-price-call-20261204.
// Runs main.ts twice and asserts the gate contract:
//   - output exists and is valid UTF-8
//   - 1-280 characters, not only whitespace
//   - contains a dollar price, "5 December" and "14:00"
//   - byte-identical across both runs (deterministic)
//   - contains the falsifier level ($51,176 support)
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { strict as assert } from "node:assert";
import test from "node:test";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const root = join(dir, "..");
const outPath = "/output/entry.txt";

function runOnce() {
  execFileSync("node", [join(root, "main.ts")], {
    cwd: root,
    stdio: "pipe",
    encoding: "utf8",
  });
  return readFileSync(outPath);
}

test("entry satisfies the gate and is deterministic", () => {
  const first = runOnce();
  const second = runOnce();

  assert.ok(first.length > 0, "output must not be empty");
  const text = first.toString("utf8");
  assert.ok(text.trim().length > 0, "output must not be only whitespace");
  assert.ok(text.length >= 1 && text.length <= 280, `length ${text.length} outside 1-280`);
  assert.match(text, /\$\d/, "must contain a dollar price");
  assert.ok(text.includes("5 December"), 'must contain "5 December"');
  assert.ok(text.includes("14:00"), 'must contain "14:00"');
  assert.ok(text.includes("$51,176"), "must contain the falsifier level $51,176");
  assert.ok(text.includes("Wrong if"), "must state what would change the call");
  assert.ok(!text.includes("  "), "must not waste characters on double spaces");
  assert.deepEqual(second, first, "two runs must be byte-identical");
});
