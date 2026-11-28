// Flow test for the Cybrsoft new-tab page (branding/cybrsoft/newtab).
// Run: node tools/branding/newtab-test.cjs [screenshot-dir]
// Uses the preinstalled Playwright/Chromium. Browser services are mocked;
// the real modules are covered by branding/cybrsoft/modules/test*.mjs.
const { chromium } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path");

const root = path.resolve(__dirname, "../..");
const shots = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "newtab-shots-"));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "newtab-"));
for (const f of fs.readdirSync(path.join(root, "branding/cybrsoft/newtab"))) {
  fs.copyFileSync(path.join(root, "branding/cybrsoft/newtab", f), path.join(dir, f));
}
const url = "file://" + path.join(dir, "newtab.html");

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ok  " + m); } else { fail++; console.log("  FAIL " + m); } };

// Installs Services/ChromeUtils mocks. `summaries` maps range -> summary.
function mocks(page, { summaries, range = "week" }) {
  return page.addInitScript(({ summaries, range }) => {
    window.__calls = [];
    const prefs = { "cybrsoft.newtab.statsRange": range };
    window.__prefs = prefs;
    window.Services = { prefs: {
      getStringPref: (k, d) => (k in prefs ? prefs[k] : d),
      setStringPref: (k, v) => { prefs[k] = v; },
    } };
    window.ChromeUtils = { importESModule: () => ({ Stats: { getSummary: async r => {
      window.__calls.push(r); return summaries[r];
    } } }) };
  }, { summaries, range });
}

const WEEK = { trackers: 1284, timeSavedMs: 64200, timeSavedText: "≈ 1 min", sites: 37, since: "2026-11-01" };
const ALL = { trackers: 48902, timeSavedMs: 2445100, timeSavedText: "≈ 41 min", sites: 812, since: "2026-11-01" };

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (opts = {}) => {
    const p = await browser.newPage({ viewport: { width: 1100, height: 800 }, ...opts });
    p.on("pageerror", e => errors.push(e.message));
    return p;
  };
  const text = async (p, sel) => (await p.locator(sel).innerText()).trim();

  // 1) week by default, toggle to all time, pref saved
  let p = await newPage();
  await mocks(p, { summaries: { week: WEEK, all: ALL } });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.trim() !== "");
  ok((await p.evaluate(() => window.__calls))[0] === "week", "week is requested by default");
  ok((await text(p, "#trackers")) === "1,284" && (await text(p, "#sites")) === "37", "week numbers shown");
  ok((await text(p, "#time")).includes("1 min"), "time saved shown");
  ok((await p.locator("#time-label").innerText()).toLowerCase().includes("estimated"), "time saved labelled estimated");
  ok(((await p.getAttribute("#stat-time", "title")) || "").includes("50 ms"), "time tooltip states the 50 ms assumption");
  ok((await p.getAttribute("#range", "aria-checked")) === "false", "toggle starts on week");
  ok(!(await p.locator("#since").isVisible()), "no 'since' line on week");
  await p.screenshot({ path: path.join(shots, "newtab-light.png") });
  await p.click("#range");
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.includes("48"));
  ok((await p.evaluate(() => window.__calls)).includes("all"), "toggle requests all time");
  ok((await p.evaluate(() => window.__prefs["cybrsoft.newtab.statsRange"])) === "all", "toggle saves the pref");
  ok((await text(p, "#trackers")) === "48,902" && (await text(p, "#sites")) === "812", "all-time numbers shown");
  ok((await p.locator("#since").isVisible()) && /2026/.test(await text(p, "#since")), "'since' line shown on all time");
  ok((await p.getAttribute("#range", "aria-checked")) === "true", "toggle aria-checked follows");
  await p.focus("#range"); await p.keyboard.press("Space");
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.includes("1,284"));
  ok(true, "toggle works from the keyboard");

  // 2) remembered range
  p = await newPage();
  await mocks(p, { summaries: { week: WEEK, all: ALL }, range: "all" });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.trim() !== "");
  ok((await p.evaluate(() => window.__calls))[0] === "all" && (await text(p, "#trackers")) === "48,902", "starts on the remembered range");

  // 3) tracker DB failure: dash + note, sites still shown
  p = await newPage();
  await mocks(p, { summaries: { week: { trackers: null, timeSavedMs: null, timeSavedText: null, sites: 5, since: null } } });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#sites").textContent.trim() === "5");
  ok((await text(p, "#trackers")) === "—" && (await text(p, "#time")) === "—", "failed source shows —");
  ok(/unavailable/i.test(await text(p, "#note")), "failed source shows 'Stats unavailable'");

  // 4) zeros: start-browsing line
  p = await newPage();
  await mocks(p, { summaries: { week: { trackers: 0, timeSavedMs: 0, timeSavedText: "< 1 min", sites: 0, since: null } } });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.trim() === "0");
  ok(/start browsing/i.test(await text(p, "#note")), "all zeros shows the start-browsing line");

  // 5) huge numbers at phone width, dark
  p = await newPage({ viewport: { width: 400, height: 800 }, colorScheme: "dark" });
  await mocks(p, { summaries: { week: { trackers: 1234567, timeSavedMs: 61728350, timeSavedText: "≈ 17 h 9 min", sites: 23456, since: null } } });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.includes("1,234,567"));
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  ok(!overflow, "no horizontal overflow at 400 px with 1,234,567");
  await p.screenshot({ path: path.join(shots, "newtab-narrow-dark.png") });

  // 6) dark, wide
  p = await newPage({ colorScheme: "dark" });
  await mocks(p, { summaries: { week: WEEK, all: ALL } });
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.trim() !== "");
  await p.screenshot({ path: path.join(shots, "newtab-dark.png") });

  // 7) preview outside the browser
  p = await newPage();
  await p.goto(url);
  await p.waitForFunction(() => document.querySelector("#trackers").textContent.trim() !== "");
  ok(/preview/i.test(await text(p, "#note")), "outside the browser it says preview");

  ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.join("; ") : ""));
  await browser.close();
  console.log(`${pass} passed, ${fail} failed  (screenshots: ${shots})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
