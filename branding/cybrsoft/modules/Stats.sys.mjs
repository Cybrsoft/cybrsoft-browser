/* Cybrsoft new-tab stats: what the new-tab page shows.
 *
 * trackers  real: Firefox's tracking database (TrackingDBService), all types
 *           (trackers, cookies, fingerprinters, cryptominers, social).
 * time      ESTIMATE: trackers × 50 ms (StatsCore.MS_PER_TRACKER).
 * sites     real: SiteCounter (distinct sites where something was blocked).
 * A field is null when its source failed; the page then shows "—", never a
 * made-up number.
 */
import {
  dayKey, timeSavedMs, formatDuration, rangeDays, buildSeries, highlights,
} from "./StatsCore.sys.mjs";
import { SiteCounter } from "./SiteCounter.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
});

const UBLOCK_ID = "uBlock0@raymondhill.net";
const PRIVACY_SETTINGS = "about:preferences#privacy";
const RANGES = ["week", "month", "all"];

function trackingDB() {
  return Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
}

function startOfDayDaysAgo(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
}

function kindFor(type) {
  const T = Ci.nsITrackingDBService;
  switch (type) {
    case T.TRACKING_COOKIES_ID: return "cookie";
    case T.FINGERPRINTERS_ID:
    case T.SUSPICIOUS_FINGERPRINTERS_ID: return "fingerprinter";
    case T.CRYPTOMINERS_ID: return "cryptominer";
    case T.SOCIAL_ID: return "social";
    default: return "tracker";
  }
}

async function protections() {
  const P = Services.prefs;
  const onOff = on => (on ? "On" : "Off");
  const checks = [
    ["tracking", "Tracking protection", PRIVACY_SETTINGS, () => {
      const cat = P.getStringPref("browser.contentblocking.category", "standard");
      if (cat === "strict") return { on: true, detail: "Strict" };
      if (cat === "standard") return { on: true, detail: "Standard" };
      return { on: null, detail: "Custom" };
    }],
    ["https", "HTTPS-only mode", PRIVACY_SETTINGS, () => {
      const on = P.getBoolPref("dom.security.https_only_mode", false);
      return { on, detail: onOff(on) };
    }],
    ["dns", "Encrypted DNS", PRIVACY_SETTINGS, () => {
      const mode = P.getIntPref("network.trr.mode", 0);
      if (mode === 3) return { on: true, detail: "On (encrypted only)" };
      if (mode === 2) return { on: true, detail: "On" };
      return { on: false, detail: "Off" };
    }],
    ["fingerprinting", "Fingerprinting protection", PRIVACY_SETTINGS, () => {
      if (P.getBoolPref("privacy.resistFingerprinting", false)) return { on: true, detail: "Strong" };
      const on = P.getBoolPref("privacy.fingerprintingProtection", false);
      return { on, detail: onOff(on) };
    }],
    ["ublock", "uBlock Origin", "about:addons", async () => {
      const addon = await lazy.AddonManager.getAddonByID(UBLOCK_ID);
      if (!addon) return { on: false, detail: "Not installed" };
      return { on: !!addon.isActive, detail: addon.isActive ? "On" : "Disabled" };
    }],
    ["cookiebanners", "Cookie banner rejection", PRIVACY_SETTINGS, () => {
      const on = [1, 2].includes(P.getIntPref("cookiebanners.service.mode", 0));
      return { on, detail: onOff(on) };
    }],
  ];
  const out = [];
  for (const [id, label, link, check] of checks) {
    try {
      out.push({ id, label, link, ...(await check()) });
    } catch (e) {
      console.error(`Cybrsoft dashboard: cannot read ${id}`, e);
      out.push({ id, label, link, on: null, detail: "Unknown" });
    }
  }
  return out;
}

export const Stats = {
  /** @param {"week"|"all"} range */
  async getSummary(range) {
    const all = range === "all";
    const out = { trackers: null, timeSavedMs: null, timeSavedText: null, sites: null, since: null };
    const sinceDays = [];

    try {
      const db = trackingDB();
      let trackers;
      if (all) {
        trackers = Number(await db.sumAllEvents()) || 0;
      } else {
        const rows = await db.getEventsByDateRange(startOfDayDaysAgo(6), new Date());
        trackers = 0;
        for (const row of rows) trackers += Number(row.getResultByName("count")) || 0;
      }
      out.trackers = trackers;
      out.timeSavedMs = timeSavedMs(trackers);
      out.timeSavedText = formatDuration(out.timeSavedMs);
      const earliest = await db.getEarliestRecordedDate();
      if (earliest) sinceDays.push(dayKey(new Date(earliest)));
    } catch (e) {
      console.error("Cybrsoft stats: tracker database unavailable", e);
    }

    try {
      const c = await SiteCounter.counts();
      out.sites = all ? c.all : c.week;
      if (c.since) sinceDays.push(c.since);
    } catch (e) {
      console.error("Cybrsoft stats: site counter unavailable", e);
    }

    if (sinceDays.length) out.since = sinceDays.sort()[0];
    return out;
  },

  /**
   * Everything the privacy dashboard shows. range: "week" | "month" | "all".
   * Parts are null when their source failed; never guessed.
   */
  async getDashboard(range) {
    range = RANGES.includes(range) ? range : "week";
    const today = dayKey(new Date());
    const out = {
      range,
      headline: { trackers: null, timeSavedMs: null, timeSavedText: null, sites: null },
      series: null,
      highlights: null,
      since: null,
      protections: await protections(),
    };

    let counter = null, daily = {};
    try {
      counter = await SiteCounter.counts(range === "month" ? 30 : 7);
      daily = await SiteCounter.daily();
      out.headline.sites = range === "all" ? counter.all : counter.week;
    } catch (e) {
      console.error("Cybrsoft dashboard: site counter unavailable", e);
    }
    out.since = counter?.since ?? null;

    try {
      const db = trackingDB();
      const sinceDays = [];
      const earliest = await db.getEarliestRecordedDate();
      if (earliest) sinceDays.push(dayKey(new Date(earliest)));
      if (counter?.since) sinceDays.push(counter.since);
      out.since = sinceDays.length ? sinceDays.sort()[0] : null;

      const days = rangeDays(range, today, out.since);
      const [y, m, d] = days[0].split("-").map(Number);
      const rows = await db.getEventsByDateRange(new Date(y, m - 1, d), new Date());
      const events = [];
      for (const row of rows) {
        events.push({
          day: String(row.getResultByName("timestamp")),
          kind: kindFor(row.getResultByName("type")),
          count: Number(row.getResultByName("count")) || 0,
        });
      }
      out.series = buildSeries(events, range, today, out.since, daily);
      out.highlights = highlights(events, days);
      out.headline.trackers = out.series.total;
      out.headline.timeSavedMs = timeSavedMs(out.series.total);
      out.headline.timeSavedText = formatDuration(out.headline.timeSavedMs);
    } catch (e) {
      console.error("Cybrsoft dashboard: tracker database unavailable", e);
      out.series = null;
      out.highlights = null;
    }
    return out;
  },
};
