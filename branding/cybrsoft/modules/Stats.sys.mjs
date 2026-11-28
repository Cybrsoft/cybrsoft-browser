/* Cybrsoft new-tab stats: what the new-tab page shows.
 *
 * trackers  real: Firefox's tracking database (TrackingDBService), all types
 *           (trackers, cookies, fingerprinters, cryptominers, social).
 * time      ESTIMATE: trackers × 50 ms (StatsCore.MS_PER_TRACKER).
 * sites     real: SiteCounter (distinct sites where something was blocked).
 * A field is null when its source failed; the page then shows "—", never a
 * made-up number.
 */
import { dayKey, timeSavedMs, formatDuration } from "./StatsCore.sys.mjs";
import { SiteCounter } from "./SiteCounter.sys.mjs";

function trackingDB() {
  return Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
}

function startOfDayDaysAgo(n) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return d;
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
};
