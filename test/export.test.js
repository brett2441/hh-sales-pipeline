import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { exportStatic } from "../scripts/export-static.mjs";

test("static export is the board file plus robots.txt", () => {
  const dir = mkdtempSync(join(tmpdir(), "hh-static-"));
  exportStatic(dir);
  const board = readFileSync(new URL("../board/index.html", import.meta.url), "utf8");
  const exported = readFileSync(join(dir, "index.html"), "utf8");
  assert.equal(exported, board);
  assert.match(readFileSync(join(dir, "robots.txt"), "utf8"), /Disallow: \//);
  assert.equal(exported.includes("data-screen=\"lock\""), false);
  assert.equal(exported.includes("/unlock"), false);
});
