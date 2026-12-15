import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import {
  accessMode,
  passwordEquals,
  passwordsMatch,
  readCookie,
  sessionCookie,
  sessionToken,
  writeAllowed,
} from "../lib/access.js";

test("access mode prefers a password over the local dev flag", () => {
  assert.equal(accessMode({}), "locked");
  assert.equal(accessMode({ HH_PIPELINE_DEV_OPEN: "1" }), "dev-open");
  assert.equal(
    accessMode({ HH_PIPELINE_PASSWORD: "x", HH_PIPELINE_DEV_OPEN: "1" }),
    "gated"
  );
});

test("session token is not the password", () => {
  const secret = randomBytes(16).toString("hex");
  const token = sessionToken(secret);
  assert.equal(token.length, 64);
  assert.notEqual(token, secret);
  assert.equal(passwordsMatch(token, secret), true);
  assert.equal(passwordsMatch(token, secret + "x"), false);
  assert.equal(passwordsMatch("short", secret), false);
  assert.equal(passwordEquals(secret, secret), true);
  assert.equal(passwordEquals("nope", secret), false);
  assert.equal(passwordEquals("", secret), false);
});

test("cookie header is httpOnly and does not carry the password", () => {
  const secret = randomBytes(8).toString("hex");
  const header = sessionCookie(sessionToken(secret), true);
  assert.match(header, /HttpOnly/);
  assert.match(header, /Secure/);
  assert.match(header, /SameSite=Lax/);
  assert.equal(header.includes(secret), false);
  assert.equal(readCookie(header, "hh_pipeline_session"), sessionToken(secret));
});

test("state-changing requests allow same-origin and none only", () => {
  function req(headers) {
    return new Request("http://127.0.0.1/unlock", { headers });
  }
  assert.equal(writeAllowed(req({ "sec-fetch-site": "same-origin" })), true);
  assert.equal(writeAllowed(req({ "sec-fetch-site": "none" })), true);
  assert.equal(writeAllowed(req({ "sec-fetch-site": "cross-site" })), false);
  assert.equal(writeAllowed(req({})), false);
  assert.equal(writeAllowed(req({ origin: "null" })), false);
  assert.equal(writeAllowed(req({ origin: "http://127.0.0.1" })), true);
});
