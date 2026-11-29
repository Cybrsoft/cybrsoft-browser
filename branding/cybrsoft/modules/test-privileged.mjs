// Tests for the privileged new-tab modules with Firefox globals mocked.
// Run: node branding/cybrsoft/modules/test-privileged.mjs
import { createHash } from "node:crypto";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ok  " + m); } else { fail++; console.log("  FAIL " + m); } };
const flush = () => new Promise(r => setTimeout(r, 0));

/* ---------------- Firefox mocks ---------------- */
const files = new Map();                     // IOUtils in-memory
const prefs = new Map([["browser.newtabpage.enabled", true]]);
const prefObservers = [];
const obsObservers = new Map();              // topic -> [observer]
const placesListeners = [];
const errors = [];
let trackerDb = { rows: [], total: 0, earliest: null, fail: false };

const W = {
  STATE_BLOCKED_TRACKING_CONTENT: 0x1000,
  STATE_BLOCKED_FINGERPRINTING_CONTENT: 0x40,
  STATE_BLOCKED_CRYPTOMINING_CONTENT: 0x800,
  STATE_BLOCKED_SOCIALTRACKING_CONTENT: 0x10000,
  STATE_COOKIES_BLOCKED_TRACKER: 0x20000000,
  STATE_LOADED_TRACKING_CONTENT: 0x2000,     // a "loaded", not blocked, flag
};
const TDB = { OTHER_COOKIES_BLOCKED_ID: 0, TRACKERS_ID: 1, TRACKING_COOKIES_ID: 2, CRYPTOMINERS_ID: 3, FINGERPRINTERS_ID: 4, SOCIAL_ID: 5, SUSPICIOUS_FINGERPRINTERS_ID: 6 };
globalThis.Ci = { nsIWebProgressListener: W, nsICryptoHash: { SHA256: 4 }, nsITrackingDBService: TDB, nsIRandomGenerator: {} };
const pad2 = n => String(n).padStart(2, "0");
const localDay = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() - offset); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
globalThis.Cc = {
  "@mozilla.org/security/hash;1": { createInstance: () => {
    let h; return { init() { h = createHash("sha256"); }, update(b) { h.update(Buffer.from(b)); },
      finish() { return h.digest("latin1"); } };
  } },
  "@mozilla.org/tracking-db-service;1": { getService: () => ({
    async getEventsByDateRange() {
      if (trackerDb.fail) throw new Error("db off");
      return trackerDb.rows.map(r => {
        const row = typeof r === "number" ? { type: TDB.TRACKERS_ID, count: r, timestamp: localDay(0) } : r;
        return { getResultByName: k => row[k] };
      });
    },
    async sumAllEvents() { if (trackerDb.fail) throw new Error("db off"); return trackerDb.total; },
    async getEarliestRecordedDate() { if (trackerDb.fail) throw new Error("db off"); return trackerDb.earliest; },
  }) },
};
globalThis.Services = {
  prefs: {
    getBoolPref: (k, d) => (prefs.has(k) ? prefs.get(k) : d),
    getIntPref: (k, d) => (prefs.has(k) ? prefs.get(k) : d),
    getStringPref: (k, d) => (prefs.has(k) ? prefs.get(k) : d),
    addObserver: (k, o) => prefObservers.push([k, o]),
  },
  obs: { addObserver: (o, t) => { if (!obsObservers.has(t)) obsObservers.set(t, []); obsObservers.get(t).push(o); } },
  eTLD: { getBaseDomain: uri => uri.host.split(".").slice(-2).join(".") },
};
globalThis.PathUtils = { profileDir: "/profile", join: (...p) => p.join("/") };
globalThis.IOUtils = {
  async readJSON(p) { if (!files.has(p)) { const e = new Error("nf"); e.name = "NotFoundError"; throw e; } return JSON.parse(files.get(p)); },
  async writeJSON(p, obj) { files.set(p, JSON.stringify(obj)); },
  profileBeforeChange: { addBlocker() {} },
};
const fakeAboutNewTab = { newTabURL: "about:newtab" };
let fakeUbo = { isActive: true };
const fakes = {
  "resource:///modules/AboutNewTab.sys.mjs": { AboutNewTab: fakeAboutNewTab },
  "resource://gre/modules/PrivateBrowsingUtils.sys.mjs": { PrivateBrowsingUtils: { isWindowPrivate: w => !!w.private } },
  "resource://gre/modules/PlacesUtils.sys.mjs": { PlacesUtils: { observers: { addListener: (types, fn) => placesListeners.push([types, fn]) } } },
  "resource://gre/modules/AddonManager.sys.mjs": { AddonManager: { getAddonByID: async id => (id === "uBlock0@raymondhill.net" ? fakeUbo : null) } },
  "resource://gre/modules/DeferredTask.sys.mjs": { DeferredTask: class { constructor(fn) { this.fn = fn; } arm() { this.armed = true; } async finalize() { if (this.armed) { this.armed = false; await this.fn(); } } } },
};
globalThis.ChromeUtils = {
  defineESModuleGetters(target, map) {
    for (const [name, url] of Object.entries(map)) Object.defineProperty(target, name, { get: () => fakes[url][name], configurable: true });
  },
  importESModule: url => fakes[url],
};
const realError = console.error;
console.error = (...a) => errors.push(a.join(" "));

const notify = (topic, subject) => (obsObservers.get(topic) || []).forEach(o => o.observe(subject, topic, null));
function fakeWindow(isPrivate = false) {
  const w = { private: isPrivate, listeners: [] };
  w.gBrowser = { addTabsProgressListener: l => w.listeners.push(l) };
  return w;
}
const browserAt = url => ({ currentURI: (() => { const u = new URL(url); return { scheme: u.protocol.slice(0, -1), host: u.hostname, spec: url }; })() });
const TOP = { isTopLevel: true }, SUB = { isTopLevel: false };
const STATS_PATH = "/profile/cybrsoft-stats.json";

/* ---------------- tests ---------------- */
console.log("privileged new-tab module tests");
const { SiteCounter } = await import("./SiteCounter.sys.mjs");
const { Stats } = await import("./Stats.sys.mjs");
const { CybrsoftStartup, NEWTAB_URL } = await import("./CybrsoftStartup.sys.mjs");

// startup: new tab URL respects the pref, and init works without `this`
const init = CybrsoftStartup.init;
init();
await flush();
ok(NEWTAB_URL === "chrome://cybrsoft/content/newtab.html", "NEWTAB_URL");
ok(fakeAboutNewTab.newTabURL === NEWTAB_URL, "newtab respects pref: enabled -> our page (init called unbound)");
prefs.set("browser.newtabpage.enabled", false);
prefObservers.filter(([k]) => k === "browser.newtabpage.enabled").forEach(([k, o]) => o.observe(null, "nsPref:changed", k));
ok(fakeAboutNewTab.newTabURL === "about:blank", "newtab respects pref: disabled -> about:blank");
prefs.set("browser.newtabpage.enabled", true);
prefObservers.forEach(([k, o]) => o.observe(null, "nsPref:changed", k));
ok(fakeAboutNewTab.newTabURL === NEWTAB_URL, "newtab respects pref: re-enabled -> our page");

// windows
const win = fakeWindow(), pwin = fakeWindow(true);
notify("browser-delayed-startup-finished", win);
notify("browser-delayed-startup-finished", pwin);
ok(win.listeners.length === 1, "normal window gets a listener");
ok(pwin.listeners.length === 0, "private window gets no listener");

const fire = (url, progress, event) => win.listeners[0].onContentBlockingEvent(browserAt(url), progress, null, event, false);
fire("https://news.example.com/a", TOP, W.STATE_BLOCKED_TRACKING_CONTENT);
await flush();
ok((await SiteCounter.counts()).week === 1, "counts a top-level blocked page");
fire("https://other.org/", SUB, W.STATE_BLOCKED_TRACKING_CONTENT);
fire("https://third.org/", TOP, W.STATE_LOADED_TRACKING_CONTENT);
fire("about:preferences", TOP, W.STATE_BLOCKED_TRACKING_CONTENT);
fire("file:///C:/x.html", TOP, W.STATE_COOKIES_BLOCKED_TRACKER);
await flush();
ok((await SiteCounter.counts()).week === 1, "ignores sub-frames, unblocked events, about: and file: pages");
fire("https://www.example.com/b", TOP, W.STATE_COOKIES_BLOCKED_TRACKER);
fire("https://news.example.com/c", TOP, W.STATE_BLOCKED_FINGERPRINTING_CONTENT);
await flush();
let c = await SiteCounter.counts();
ok(c.week === 1 && c.all === 1, "same site (base domain) counts once");
fire("https://shop.test/", TOP, W.STATE_BLOCKED_SOCIALTRACKING_CONTENT);
await flush();
ok((await SiteCounter.counts()).all === 2, "a second site counts");

// history clear keeps counts and rotates key; no names on disk
await SiteCounter._saveNow();
const keyBefore = JSON.parse(files.get(STATS_PATH)).key;
notify("sanitizer-sanitization-complete", null);
await flush(); await flush();
c = await SiteCounter.counts();
const saved = files.get(STATS_PATH);
ok(c.week === 2 && c.all === 2, "history clear keeps counts");
ok(Object.keys(JSON.parse(saved).sites).length === 0, "history clear drops hashes");
ok(JSON.parse(saved).key && JSON.parse(saved).key !== keyBefore, "history clear rotates key");
fire("https://shop.test/", TOP, W.STATE_BLOCKED_TRACKING_CONTENT);
await flush();
await SiteCounter._saveNow();
const text = files.get(STATS_PATH);
ok(!/example|shop|news/.test(text), "saved JSON contains no site names");
ok((await SiteCounter.counts()).all === 3, "revisit after clear counts again (accepted cost)");

// places: deletion clears, expiration doesn't
const [, placesFn] = placesListeners[0];
const allBefore = (await SiteCounter.counts()).all;
const k1 = JSON.parse(files.get(STATS_PATH)).key;
placesFn([{ type: "page-removed", reason: 1, REASON_DELETED: 0, REASON_EXPIRED: 1 }]);
await flush(); await flush();
ok(JSON.parse(files.get(STATS_PATH)).key === k1, "history expiration does not trigger a clear");
placesFn([{ type: "history-cleared" }]);
await flush(); await flush();
ok(JSON.parse(files.get(STATS_PATH)).key !== k1 && (await SiteCounter.counts()).all === allBefore, "places history-cleared triggers a clear, counts kept");

// Stats
trackerDb = { rows: [3, 4], total: 1000, earliest: new Date(2026, 10, 1).getTime(), fail: false };
let s = await Stats.getSummary("week");
ok(s.trackers === 7 && s.timeSavedMs === 350 && s.timeSavedText === "< 1 min", "week sums rows");
ok(typeof s.sites === "number", "week has sites");
s = await Stats.getSummary("all");
ok(s.trackers === 1000 && s.timeSavedMs === 50000 && s.sites === (await SiteCounter.counts()).all, "all uses sumAllEvents and all-time sites");
ok(s.since === "2026-11-01", "since = earliest of tracker DB and counter");
trackerDb.fail = true;
s = await Stats.getSummary("week");
ok(s.trackers === null && s.timeSavedMs === null && s.timeSavedText === null && typeof s.sites === "number", "tracker db failure -> null trackers, sites still shown");

// ---- dashboard ----
trackerDb = {
  fail: false, total: 0, earliest: new Date(2026, 0, 1).getTime(),
  rows: [
    { type: TDB.TRACKERS_ID, count: 5, timestamp: localDay(0) },
    { type: TDB.TRACKING_COOKIES_ID, count: 2, timestamp: localDay(0) },
    { type: TDB.SUSPICIOUS_FINGERPRINTERS_ID, count: 1, timestamp: localDay(1) },
    { type: TDB.FINGERPRINTERS_ID, count: 1, timestamp: localDay(1) },
    { type: 99, count: 3, timestamp: localDay(2) },
  ],
};
let d = await Stats.getDashboard("week");
ok(d.range === "week" && d.series.buckets.length === 7, "dashboard week: 7 buckets");
ok(d.series.byKind.tracker === 8 && d.series.byKind.cookie === 2 && d.series.byKind.fingerprinter === 2, "dashboard week sums by kind (suspicious fp -> fingerprinter)");
ok(d.series.buckets[4].byKind.tracker === 3, "unknown type counts as tracker");
ok(d.headline.trackers === 12 && d.headline.timeSavedMs === 600 && typeof d.headline.timeSavedText === "string", "headline from series");
ok(d.headline.sites === (await SiteCounter.counts(7)).week, "week sites = 7-day count");
ok(d.highlights.busiestDay.count === 7 && d.highlights.dailyAverage === 2, "highlights");
ok(d.since === "2026-01-01", "since from tracker db earliest");
d = await Stats.getDashboard("month");
ok(d.series.buckets.length === 30 && d.headline.sites === (await SiteCounter.counts(30)).week, "month uses 30-day sites");
d = await Stats.getDashboard("bogus");
ok(d.range === "week", "unknown range falls back to week");

// protections
prefs.set("browser.contentblocking.category", "strict");
prefs.set("dom.security.https_only_mode", true);
prefs.set("network.trr.mode", 2);
prefs.set("privacy.fingerprintingProtection", true);
prefs.set("cookiebanners.service.mode", 1);
fakeUbo = { isActive: true };
let pr = (await Stats.getDashboard("week")).protections;
ok(pr.map(p => p.id).join() === "tracking,https,dns,fingerprinting,ublock,cookiebanners", "protections: fixed order");
ok(pr.every(p => p.on === true), "protections: all on");
ok(pr.find(p => p.id === "tracking").detail === "Strict", "tracking detail Strict");
fakeUbo = { isActive: false };
pr = (await Stats.getDashboard("week")).protections;
const ub = pr.find(p => p.id === "ublock");
ok(ub.on === false && ub.link === "about:addons", "protections: ubo disabled");
fakeUbo = null;
ok((await Stats.getDashboard("week")).protections.find(p => p.id === "ublock").on === false, "protections: ubo missing");
prefs.set("browser.contentblocking.category", "custom");
prefs.set("network.trr.mode", 5);
pr = (await Stats.getDashboard("week")).protections;
ok(pr.find(p => p.id === "tracking").on === null && pr.find(p => p.id === "tracking").detail === "Custom", "tracking custom -> on null, Custom");
ok(pr.find(p => p.id === "dns").on === false && pr.find(p => p.id === "dns").link === "about:preferences#privacy", "dns off with settings link");

trackerDb.fail = true;
d = await Stats.getDashboard("week");
ok(d.headline.trackers === null && d.series === null && d.highlights === null && typeof d.headline.sites === "number" && d.protections.length === 6,
   "tracker db failure -> null stats, sites and protections still there");
trackerDb.fail = false;

// corrupt file loads as empty
files.set(STATS_PATH, "{not json");
SiteCounter._reset();
await SiteCounter._load();
c = await SiteCounter.counts();
ok(c.week === 0 && c.all === 0, "corrupt file loads as empty");
ok(errors.some(e => /stats/i.test(e)), "corrupt file is logged");

console.error = realError;
console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
