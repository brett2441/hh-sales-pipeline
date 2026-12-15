import {
  COOKIE,
  accessMode,
  passwordsMatch,
  readCookie,
} from "../lib/access.js";
import { currentBoardHtml } from "../lib/board.js";
import { gateHtml } from "../lib/gate.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function html(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET(request) {
  const mode = accessMode();
  if (mode === "dev-open") return html(currentBoardHtml());
  if (mode === "locked") return html(gateHtml({ unconfigured: true }));
  const cookie = readCookie(request.headers.get("cookie"), COOKIE);
  const password = process.env.HH_PIPELINE_PASSWORD || "";
  if (passwordsMatch(cookie, password)) return html(currentBoardHtml());
  return html(gateHtml());
}
