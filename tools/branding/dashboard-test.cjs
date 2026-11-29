// Flow test for the Cybrsoft privacy dashboard (branding/cybrsoft/dashboard).
// Run: node tools/branding/dashboard-test.cjs [screenshot-dir]
// Browser services are mocked; real modules are tested in branding/cybrsoft/modules.
const { chromium } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path");

const root = path.resolve(__dirname, "../..");
const shots = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "dash-shots-"));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dash-"));
for (const f of fs.readdirSync(path.join(root, "branding/cybrsoft/dashboard"))) {
  let body = fs.readFileSync(path.join(root, "branding/cybrsoft/dashboard", f), "utf8");
  // The page is served as about:protections, so it uses absolute chrome:// URLs
  // and a chrome: CSP. Map them to the local copy for this file:// test.
  if (f.endsWith(".html")) {
    if (!body.includes('href="chrome://cybrsoft/content/dashboard.css"') || !body.includes('src="chrome://cybrsoft/content/dashboard.js"')) {
      throw new Error("dashboard.html must load its CSS/JS from chrome://cybrsoft/content/ (it is served as about:protections)");
    }
    body = body.replaceAll("chrome://cybrsoft/content/", "").replaceAll("chrome:", "'self'");
  }
  fs.writeFileSync(path.join(dir, f), body);
}
const url = "file://" + path.join(dir, "dashboard.html");

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ok  " + m); } else { fail++; console.log("  FAIL " + m); } };

const KINDS = ["tracker", "cookie", "fingerprinter", "social", "cryptominer"];
const kinds = (a, b, c, d, e) => ({ tracker: a, cookie: b, fingerprinter: c, social: d, cryptominer: e });
function days(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) { const d = new Date(2026, 10, 29); d.setDate(d.getDate() - i); out.push(d.toISOString().slice(0, 10)); }
  return out;
}
function dash(range, n, sites = true) {
  const buckets = days(n).map((day, i) => {
    const byKind = kinds(10 + i, 4, i % 3, 2, i === 3 ? 1 : 0);
    return { key: day, from: day, to: day, byKind, total: Object.values(byKind).reduce((a, b) => a + b, 0), sites: sites ? 3 + i : null };
  });
  const byKind = kinds(0, 0, 0, 0, 0);
  for (const b of buckets) for (const k of KINDS) byKind[k] += b.byKind[k];
  const total = Object.values(byKind).reduce((a, b) => a + b, 0);
  return {
    range,
    headline: { trackers: total, timeSavedMs: total * 50, timeSavedText: "≈ 1 min", sites: 42 },
    series: { buckets, byKind, total },
    highlights: { busiestDay: { day: buckets[n - 1].key, count: buckets[n - 1].total }, dailyAverage: Math.round(total / n) },
    since: "2026-11-01",
    protections: [
      { id: "tracking", label: "Tracking protection", on: true, detail: "Strict", link: "about:preferences#privacy" },
      { id: "https", label: "HTTPS-only mode", on: true, detail: "On", link: "about:preferences#privacy" },
      { id: "dns", label: "Encrypted DNS", on: false, detail: "Off", link: "about:preferences#privacy" },
      { id: "fingerprinting", label: "Fingerprinting protection", on: true, detail: "On", link: "about:preferences#privacy" },
      { id: "ublock", label: "uBlock Origin", on: true, detail: "On", link: "about:addons" },
      { id: "cookiebanners", label: "Cookie banner rejection", on: null, detail: "Unknown", link: "about:preferences#privacy" },
    ],
  };
}

function mocks(page, { data, range = "week" }) {
  return page.addInitScript(({ data, range }) => {
    window.__calls = [];
    const prefs = { "cybrsoft.dashboard.range": range };
    window.__prefs = prefs;
    window.Services = { prefs: {
      getStringPref: (k, d) => (k in prefs ? prefs[k] : d),
      setStringPref: (k, v) => { prefs[k] = v; },
    } };
    window.ChromeUtils = { importESModule: () => ({ Stats: { getDashboard: async r => { window.__calls.push(r); return data[r]; } } }) };
  }, { data, range });
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const newPage = async (opts = {}) => {
    const p = await browser.newPage({ viewport: { width: 1200, height: 1500 }, ...opts });
    p.on("pageerror", e => errors.push(e.message));
    return p;
  };
  const text = async (p, sel) => (await p.locator(sel).innerText()).trim();
  const loaded = p => p.waitForFunction(() => document.body.dataset.state === "ready");
  const DATA = { week: dash("week", 7), month: dash("month", 30), all: dash("all", 5, false) };

  let p = await newPage();
  await mocks(p, { data: DATA });
  await p.goto(url); await loaded(p);
  ok((await p.evaluate(() => window.__calls))[0] === "week", "week by default");
  ok((await p.getAttribute('[data-range="week"]', "aria-checked")) === "true", "week radio checked");
  ok((await text(p, "#h-trackers")) === DATA.week.headline.trackers.toLocaleString("en-US"), "headline trackers formatted");
  ok(/estimated/i.test(await text(p, "#h-time-label")), "time labelled estimated");
  ok((await text(p, "#h-sites")) === "42", "headline sites");
  ok((await p.locator(".bar").count()) === 7, "7 bars for week");
  await p.focus(".bar >> nth=6");
  const tip = await text(p, "#tooltip");
  ok(/Trackers\s*16/.test(tip) && /Sites protected\s*9/.test(tip), "tooltip on focus shows per-kind numbers and sites");
  const kindsOrder = await p.locator("#kinds li .k-label").allInnerTexts();
  ok(kindsOrder.join("|") === "Trackers|Tracking cookies|Fingerprinters|Social trackers|Cryptominers", "by-kind list in fixed order");
  ok(/Busiest day/i.test(await text(p, "#highlights")) && /average/i.test(await text(p, "#highlights")), "highlights shown");
  const dnsRow = p.locator('#protections [data-id="dns"]');
  ok(/Off/.test(await dnsRow.innerText()) && (await dnsRow.locator("a").getAttribute("href")) === "about:preferences#privacy", "off protection shows Off + settings link");
  ok(/Strict/.test(await text(p, '#protections [data-id="tracking"]')), "tracking shows Strict");
  ok(/Unknown/.test(await text(p, '#protections [data-id="cookiebanners"]')), "unknown status shown as Unknown");
  ok((await p.locator("#how").count()) === 1 && /uBlock/i.test(await text(p, "#how")), "how-we-count section mentions uBlock");
  await p.click("#table-toggle");
  ok((await p.locator("#data-table tbody tr").count()) === 7, "table view lists every bucket");
  await p.click("#table-toggle");
  await p.screenshot({ path: path.join(shots, "dashboard-light.png"), fullPage: true });

  await p.click('[data-range="month"]'); await p.waitForFunction(() => document.querySelectorAll(".bar").length === 30);
  ok((await p.evaluate(() => window.__prefs["cybrsoft.dashboard.range"])) === "month", "month saved to pref");
  await p.click('[data-range="all"]'); await p.waitForFunction(() => document.querySelectorAll(".bar").length === 5);
  ok(/since/i.test(await text(p, "#highlights")), "all shows since");
  await p.focus(".bar >> nth=0");
  ok(!/Sites protected/.test(await text(p, "#tooltip")), "all-range tooltip has no sites line (no per-bucket sites)");
  await p.focus('[data-range="all"]'); await p.keyboard.press("ArrowLeft");
  await p.waitForFunction(() => window.__prefs["cybrsoft.dashboard.range"] === "month");
  ok(true, "range radios work with arrow keys");

  // remembered range
  p = await newPage();
  await mocks(p, { data: DATA, range: "month" });
  await p.goto(url); await loaded(p);
  ok((await p.evaluate(() => window.__calls))[0] === "month", "starts on remembered range");

  // zeros
  const Z = dash("week", 7);
  Z.series = { buckets: Z.series.buckets.map(b => ({ ...b, byKind: kinds(0, 0, 0, 0, 0), total: 0, sites: 0 })), byKind: kinds(0, 0, 0, 0, 0), total: 0 };
  Z.headline = { trackers: 0, timeSavedMs: 0, timeSavedText: "< 1 min", sites: 0 };
  Z.highlights = { busiestDay: null, dailyAverage: 0 };
  p = await newPage();
  await mocks(p, { data: { week: Z } });
  await p.goto(url); await loaded(p);
  ok((await text(p, "#h-trackers")) === "0" && (await p.locator(".bar").count()) === 7, "zeros render");
  ok(/Nothing blocked yet/i.test(await text(p, "#highlights")), "zeros: no busiest day");

  // failed series
  const F = dash("week", 7);
  F.series = null; F.highlights = null; F.headline = { trackers: null, timeSavedMs: null, timeSavedText: null, sites: 3 };
  p = await newPage();
  await mocks(p, { data: { week: F } });
  await p.goto(url); await loaded(p);
  ok((await text(p, "#h-trackers")) === "—" && /unavailable/i.test(await text(p, "#chart")), "null series shows — and Chart unavailable");

  // narrow dark
  p = await newPage({ viewport: { width: 400, height: 1800 }, colorScheme: "dark" });
  await mocks(p, { data: DATA, range: "month" });
  await p.goto(url); await loaded(p);
  ok(!(await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), "no horizontal overflow at 400 px");
  await p.screenshot({ path: path.join(shots, "dashboard-narrow-dark.png"), fullPage: true });

  p = await newPage({ colorScheme: "dark" });
  await mocks(p, { data: DATA });
  await p.goto(url); await loaded(p);
  await p.screenshot({ path: path.join(shots, "dashboard-dark.png"), fullPage: true });

  // preview
  p = await newPage();
  await p.goto(url); await loaded(p);
  ok(/preview/i.test(await text(p, "#notice")), "outside the browser it says preview");

  ok(errors.length === 0, "no page errors" + (errors.length ? ": " + errors.join("; ") : ""));
  await browser.close();
  console.log(`${pass} passed, ${fail} failed  (screenshots: ${shots})`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
