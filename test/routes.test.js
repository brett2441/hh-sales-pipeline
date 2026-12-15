import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { embedBoard } from "../scripts/embed-board.mjs";
import { resetRateLimit } from "../lib/access.js";

embedBoard();
const boardFile = readFileSync(new URL("../board/index.html", import.meta.url), "utf8");
const { boardHtml } = await import("../lib/board-html.js");
const { GET } = await import("../app/route.js");
const { POST } = await import("../app/unlock/route.js");

function clearEnv() {
  delete process.env.HH_PIPELINE_PASSWORD;
  delete process.env.HH_PIPELINE_DEV_OPEN;
  resetRateLimit();
}

describe("routes", { concurrency: false }, () => {
  test("dev open returns the board file and nothing else", async () => {
    clearEnv();
    process.env.HH_PIPELINE_DEV_OPEN = "1";
    process.env.NODE_ENV = "development";
    const res = await GET(new Request("http://127.0.0.1/"));
    assert.equal(res.status, 200);
    assert.equal(await res.text(), boardFile);
  });

  test("missing password stays locked and does not send the board", async () => {
    clearEnv();
    process.env.NODE_ENV = "production";
    const res = await GET(new Request("http://127.0.0.1/"));
    const body = await res.text();
    assert.equal(res.status, 200);
    assert.match(body, /data-screen="lock"/);
    assert.match(body, /password is not set yet/);
    assert.equal(body.includes("J4950"), false);
    assert.equal(body.includes("Alder"), false);
    assert.match(body, /noindex, nofollow/);
    assert.match(body, /Live\.2\.100, Inc\./);
  });

  test("password gates the board until the cookie matches", async () => {
    clearEnv();
    const secret = randomBytes(18).toString("hex");
    process.env.HH_PIPELINE_PASSWORD = secret;
    process.env.HH_PIPELINE_DEV_OPEN = "1";
    process.env.NODE_ENV = "production";

    const locked = await GET(new Request("http://127.0.0.1/"));
    const lockedBody = await locked.text();
    assert.match(lockedBody, /Enter the password/);
    assert.equal(lockedBody.includes("J4950"), false);
    assert.equal(lockedBody.includes(secret), false);

    const bad = await POST(
      new Request("http://127.0.0.1/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "sec-fetch-site": "same-origin",
        },
        body: new URLSearchParams({ password: "wrong-value" }),
      })
    );
    const badBody = await bad.text();
    assert.equal(bad.status, 401);
    assert.match(badBody, /does not match/);
    assert.equal(badBody.includes("J4950"), false);
    assert.equal(bad.headers.get("set-cookie"), null);

    const cross = await POST(
      new Request("http://127.0.0.1/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "sec-fetch-site": "cross-site",
        },
        body: new URLSearchParams({ password: secret }),
      })
    );
    assert.equal(cross.status, 403);
    assert.equal((await cross.text()).includes("J4950"), false);

    const ok = await POST(
      new Request("http://127.0.0.1/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "sec-fetch-site": "same-origin",
        },
        body: new URLSearchParams({ password: secret }),
      })
    );
    assert.equal(ok.status, 303);
    assert.equal(ok.headers.get("location"), "/");
    const setCookie = ok.headers.get("set-cookie");
    assert.match(setCookie, /HttpOnly/);
    assert.equal(setCookie.includes(secret), false);

    const opened = await GET(
      new Request("http://127.0.0.1/", { headers: { cookie: setCookie.split(";")[0] } })
    );
    assert.equal(await opened.text(), boardHtml);
  });

  test("twelve failures then a wait response", async () => {
    clearEnv();
    process.env.HH_PIPELINE_PASSWORD = randomBytes(12).toString("hex");
    for (let i = 0; i < 12; i += 1) {
      const res = await POST(
        new Request("http://127.0.0.1/unlock", {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            "sec-fetch-site": "same-origin",
            "x-forwarded-for": "203.0.113.10",
          },
          body: new URLSearchParams({ password: "n" + i }),
        })
      );
      assert.equal(res.status, 401);
    }
    const limited = await POST(
      new Request("http://127.0.0.1/unlock", {
        method: "POST",
        headers: {
          "content-type": "application/x-www-form-urlencoded",
          "sec-fetch-site": "same-origin",
          "x-forwarded-for": "203.0.113.10",
        },
        body: new URLSearchParams({ password: process.env.HH_PIPELINE_PASSWORD }),
      })
    );
    assert.equal(limited.status, 429);
    assert.match(await limited.text(), /Too many tries/);
  });
});
