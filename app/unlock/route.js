import {
  accessMode,
  clientIp,
  isSecureRequest,
  passwordEquals,
  recordFailure,
  sessionCookie,
  sessionToken,
  tooManyFailures,
  writeAllowed,
} from "../../lib/access.js";
import { gateHtml, limitedHtml, refusedHtml } from "../../lib/gate.js";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function html(body, status, extra) {
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "private, no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex, nofollow",
  };
  if (extra) Object.assign(headers, extra);
  return new Response(body, { status, headers });
}

export async function POST(request) {
  if (!writeAllowed(request)) return html(refusedHtml(), 403);
  if (accessMode() !== "gated") return html(gateHtml({ unconfigured: true }), 404);

  const ip = clientIp(request);
  if (tooManyFailures(ip)) return html(limitedHtml(), 429);

  let submitted = "";
  try {
    const form = await request.formData();
    submitted = String(form.get("password") ?? "");
  } catch {
    submitted = "";
  }

  const expected = process.env.HH_PIPELINE_PASSWORD || "";
  if (submitted.length === 0 || submitted.length > 200 || !passwordEquals(submitted, expected)) {
    recordFailure(ip);
    return html(gateHtml({ error: true }), 401);
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: "/",
      "Cache-Control": "private, no-store",
      "Set-Cookie": sessionCookie(sessionToken(expected), isSecureRequest(request)),
    },
  });
}
