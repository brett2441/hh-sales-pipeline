const base = process.argv[2];
const gated = process.argv.includes("--gated");
if (!base) {
  console.error("Usage: node scripts/check-server.mjs http://127.0.0.1:4321 [--gated]");
  process.exit(1);
}

function abs(path) {
  return new URL(path, base.endsWith("/") ? base : base + "/").toString();
}

const home = await fetch(abs("/"));
const homeText = await home.text();
if (gated) {
  if (!homeText.includes('data-screen="lock"') || homeText.includes("J4950")) {
    console.error("gated home leaked the board or skipped the lock");
    process.exit(1);
  }
  const secret = process.env.HH_PIPELINE_PASSWORD;
  if (!secret) {
    console.error("HH_PIPELINE_PASSWORD is required for --gated");
    process.exit(1);
  }
  const bad = await fetch(abs("/unlock"), {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "sec-fetch-site": "same-origin",
    },
    body: new URLSearchParams({ password: "wrong-value" }),
    redirect: "manual",
  });
  const badText = await bad.text();
  if (bad.status !== 401 || badText.includes("J4950")) {
    console.error("bad password was not refused");
    process.exit(1);
  }
  const ok = await fetch(abs("/unlock"), {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "sec-fetch-site": "same-origin",
    },
    body: new URLSearchParams({ password: secret }),
    redirect: "manual",
  });
  if (ok.status !== 303) {
    console.error("good password status " + ok.status);
    process.exit(1);
  }
  const cookie = (ok.headers.get("set-cookie") || "").split(";")[0];
  const opened = await fetch(abs("/"), { headers: { cookie } });
  const openedText = await opened.text();
  if (!openedText.includes("J4950") || !openedText.includes("Mock-up with example data")) {
    console.error("cookie did not open the board");
    process.exit(1);
  }
} else if (!homeText.includes("J4950") || !homeText.includes("Mock-up with example data")) {
  console.error("dev server did not serve the board");
  process.exit(1);
}

for (const path of ["/board/index.html", "/lib/board-html.js", "/dist/index.html"]) {
  const res = await fetch(abs(path));
  const text = await res.text();
  if (res.status === 200 && text.includes("J4950")) {
    console.error(path + " is publicly readable");
    process.exit(1);
  }
}

console.log(gated ? "gated server ok" : "dev server ok");
