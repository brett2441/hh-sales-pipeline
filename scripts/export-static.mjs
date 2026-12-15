import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function exportStatic(outDir = join(root, "dist")) {
  mkdirSync(outDir, { recursive: true });
  copyFileSync(join(root, "board", "index.html"), join(outDir, "index.html"));
  writeFileSync(join(outDir, "robots.txt"), "User-agent: *\nDisallow: /\n");
  return outDir;
}

if (process.argv[1] && process.argv[1].endsWith("export-static.mjs")) {
  const out = exportStatic();
  console.log("Wrote static files to " + out);
}
