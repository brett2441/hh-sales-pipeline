import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

export function embedBoard() {
  const html = readFileSync(join(root, "board", "index.html"), "utf8");
  mkdirSync(join(root, "lib"), { recursive: true });
  writeFileSync(
    join(root, "lib", "board-html.js"),
    "export const boardHtml = " + JSON.stringify(html) + ";\n"
  );
  return html;
}

if (process.argv[1] && process.argv[1].endsWith("embed-board.mjs")) {
  embedBoard();
}
