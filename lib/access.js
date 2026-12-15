import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "hh_pipeline_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const WINDOW_MS = 15 * 60 * 1000;
const FAIL_LIMIT = 12;

const fails = new Map();

export function sessionToken(password) {
  return createHmac("sha256", String(password))
    .update("hh-sales-pipeline-v1")
    .digest("hex");
}

export function passwordEquals(submitted, expected) {
  const given = sessionToken(submitted ? String(submitted) : "\0");
  const want = sessionToken(expected ? String(expected) : "\0");
  const same = timingSafeEqual(Buffer.from(given), Buffer.from(want));
  if (!submitted || !expected) return false;
  return same;
}

export function passwordsMatch(cookieValue, password) {
  if (!password || !cookieValue) return false;
  const expected = Buffer.from(sessionToken(password));
  const given = Buffer.from(String(cookieValue));
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

export function readCookie(header, name) {
  if (!header) return "";
  const parts = String(header).split(";");
  for (const part of parts) {
    const i = part.indexOf("=");
    if (i === -1) continue;
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return "";
}

export function isSecureRequest(request) {
  const proto = request.headers.get("x-forwarded-proto") || "";
  if (proto.split(",")[0].trim() === "https") return true;
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function sessionCookie(token, secure) {
  const bits = [
    COOKIE + "=" + token,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=" + MAX_AGE,
  ];
  if (secure) bits.push("Secure");
  return bits.join("; ");
}

export function accessMode(env = process.env) {
  if (env.HH_PIPELINE_PASSWORD) return "gated";
  if (env.HH_PIPELINE_DEV_OPEN === "1") return "dev-open";
  return "locked";
}

export function writeAllowed(request) {
  const site = request.headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return false;
  return true;
}

export function clientIp(request) {
  const fwd = request.headers.get("x-forwarded-for") || "";
  const ip = fwd.split(",")[0].trim();
  return (ip || "local").slice(0, 80);
}

export function resetRateLimit() {
  fails.clear();
}

export function tooManyFailures(ip) {
  const now = Date.now();
  const recent = (fails.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  fails.set(ip, recent);
  return recent.length >= FAIL_LIMIT;
}

export function recordFailure(ip) {
  const now = Date.now();
  const recent = (fails.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  fails.set(ip, recent);
  if (fails.size > 5000) fails.clear();
}
