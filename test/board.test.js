import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const html = readFileSync(new URL("../board/index.html", import.meta.url), "utf8");

const COLUMNS = [
  "Strong Lead",
  "Deposit Expected",
  "Plans",
  "Deposit Received",
  "Building Permit Number",
  "Foundation Status",
  "Delivery Status",
];

function fresh() {
  const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", {
    url: "http://127.0.0.1/",
    runScripts: "dangerously",
  });
  if (dom.window.localStorage.getItem("hhsp_mockup_v1")) {
    dom.window.localStorage.removeItem("hhsp_mockup_v1");
  }
  dom.window.document.open();
  dom.window.document.write(html);
  dom.window.document.close();
  return dom;
}

test("markup keeps the banner, footer, noindex tag, and hub link", () => {
  assert.match(html, /Mock-up with example data/);
  assert.match(html, /&copy; Live\.2\.100, Inc\./);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.equal(html.includes("../hh-hub-mockup/"), false);
  assert.equal(
    html.split("https://lifetimeemployees.com/app/hh-hub-mockup/").length - 1,
    2
  );
  assert.match(html, /hhsp_mockup_v1/);
  for (const name of COLUMNS) assert.ok(html.includes(name), name);
  for (let n = 4950; n <= 4965; n += 1) assert.ok(html.includes("J" + n), "J" + n);
});

test("board renders example data, filter, move, panel, and reset", () => {
  const dom = fresh();
  const { document, localStorage, confirm } = dom.window;
  void confirm;

  assert.deepEqual(
    [...document.querySelectorAll(".colhead .t span:last-child")].map((el) => el.textContent),
    COLUMNS
  );
  assert.equal(document.querySelectorAll(".k").length, 16);
  assert.match(document.querySelector("#stats").textContent, /16/);
  assert.match(document.querySelector("#stats").textContent, /\$5\.34M/);
  assert.match(document.querySelector("#stats").textContent, /4/);
  assert.equal(document.querySelectorAll(".flag").length, 4);
  assert.equal(document.querySelector(".nudge .ct").textContent, "6");
  assert.match(document.querySelector("#today").textContent, /\(example data\)/);
  assert.equal(
    document.querySelector("a.btn").getAttribute("href"),
    "https://lifetimeemployees.com/app/hh-hub-mockup/"
  );

  const jobs = [...document.querySelectorAll(".job")].map((el) => el.textContent).sort();
  const expected = [];
  for (let n = 4950; n <= 4965; n += 1) expected.push("J" + n);
  assert.deepEqual(jobs, expected);

  document.querySelector('#seg button[data-v="Deb"]').click();
  const debNames = [...document.querySelectorAll(".cust")].map((el) => el.textContent).sort();
  assert.deepEqual(debNames, [
    "Brookes",
    "Dunmore",
    "Fairbanks",
    "Holloway",
    "Jessup",
    "Maddox",
    "Oakes",
    "Pruitt",
  ]);
  assert.equal(document.querySelector("#stats").textContent.includes("8"), true);

  document.querySelector('#seg button[data-v="Brenden"]').click();
  assert.equal(document.querySelectorAll(".k").length, 8);
  assert.equal(
    [...document.querySelectorAll(".nitem b")].some((el) => el.textContent.includes("Pruitt")),
    false
  );

  document.querySelector('#seg button[data-v="all"]').click();
  assert.equal(document.querySelectorAll(".k").length, 16);

  const alder = [...document.querySelectorAll(".k")].find((card) =>
    card.textContent.includes("Alder")
  );
  alder.querySelector(".mv").click();
  assert.equal(document.querySelector("#sheet").classList.contains("on"), true);
  document.querySelector('#sheet button[data-to="1"]').click();
  assert.match(document.querySelector("#toast").textContent, /Alder J4950 moved to Deposit Expected/);
  assert.ok(document.querySelector("#col1").textContent.includes("Alder"));
  assert.equal(document.querySelector("#col0").textContent.includes("Alder"), false);

  const stored = JSON.parse(localStorage.getItem("hhsp_mockup_v1"));
  const moved = stored.cards.find((card) => card.job === "J4950");
  assert.equal(moved.col, 1);
  assert.equal(moved.days, 0);
  assert.equal(moved.depAmt, 15000);

  document.querySelector("#col1 .k").click();
  const panel = document.querySelector("#panel");
  assert.equal(panel.classList.contains("on"), true);
  assert.match(panel.textContent, /Checkpoints/);
  assert.match(panel.textContent, /Deposit Expected/);
  assert.equal(
    panel.querySelector("a.btn").getAttribute("href"),
    "https://lifetimeemployees.com/app/hh-hub-mockup/#byjob"
  );
  const notes = panel.querySelector("textarea");
  notes.value = "Porch quote";
  notes.dispatchEvent(new dom.window.Event("input", { bubbles: true }));
  assert.match(localStorage.getItem("hhsp_mockup_v1"), /Porch quote/);
  document.querySelector("#pclose").click();
  assert.equal(panel.classList.contains("on"), false);

  const calloway = [...document.querySelectorAll(".k")].find((card) =>
    card.textContent.includes("Calloway")
  );
  const plans = document.querySelector("#col2");
  calloway.dispatchEvent(new dom.window.Event("dragstart", { bubbles: true }));
  plans.dispatchEvent(new dom.window.Event("dragover", { bubbles: true, cancelable: true }));
  plans.dispatchEvent(new dom.window.Event("drop", { bubbles: true, cancelable: true }));
  assert.ok(document.querySelector("#col2").textContent.includes("Calloway"));
  assert.match(document.querySelector("#toast").textContent, /moved to Plans/);

  dom.window.confirm = () => true;
  document.querySelector("#reset").click();
  assert.equal(document.querySelectorAll(".k").length, 16);
  assert.ok(document.querySelector("#col0").textContent.includes("Alder"));
  assert.equal(document.querySelector("#col0").textContent.includes("Calloway"), true);
  assert.equal(JSON.parse(localStorage.getItem("hhsp_mockup_v1")).filter, "all");
  assert.equal(
    JSON.parse(localStorage.getItem("hhsp_mockup_v1")).cards.find((card) => card.job === "J4950").notes,
    "Met at the lot. Wants a covered porch. Financing pre-approved."
  );
});

test("saved localStorage is kept on the next load", () => {
  const first = fresh();
  first.window.document.querySelector('#seg button[data-v="Deb"]').click();
  const raw = first.window.localStorage.getItem("hhsp_mockup_v1");
  const second = new JSDOM(html, {
    url: "http://127.0.0.1/",
    runScripts: "dangerously",
    beforeParse(window) {
      window.localStorage.setItem("hhsp_mockup_v1", raw);
    },
  });
  assert.equal(second.window.document.querySelectorAll(".k").length, 8);
  assert.equal(
    second.window.document.querySelector('#seg button[data-v="Deb"]').classList.contains("on"),
    true
  );
});
