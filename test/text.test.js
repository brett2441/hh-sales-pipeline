import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = new URL("..", import.meta.url);
const skip = new Set(["node_modules", "dist", ".git"]);
const banned = [String.fromCharCode(0x2014), String.fromCharCode(0x2013)];

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name) || name.startsWith(".next")) continue;
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) walk(path, out);
    else if (/\.(html|js|mjs|md|txt|json)$/.test(name)) out.push(path);
  }
  return out;
}

test("project text has no em dashes or en dashes", () => {
  const files = walk(new URL(root).pathname, []);
  const hits = [];
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const ch of banned) {
      if (text.includes(ch)) hits.push(file);
    }
  }
  assert.deepEqual(hits, []);
});
