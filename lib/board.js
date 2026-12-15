import { readFileSync } from "node:fs";
import { join } from "node:path";
import { boardHtml } from "./board-html.js";

export function currentBoardHtml() {
  if (process.env.NODE_ENV === "production") return boardHtml;
  return readFileSync(join(process.cwd(), "board", "index.html"), "utf8");
}
