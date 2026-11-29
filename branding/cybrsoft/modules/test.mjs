// Tests for the new-tab stats core. Run: node branding/cybrsoft/modules/test.mjs
import {
  MS_PER_TRACKER, dayKey, lastDays, emptyState, normalize, recordSite,
  freeze, prune, counts, formatDuration, timeSavedMs,
  KINDS, rangeDays, buildSeries, highlights,
} from "./StatsCore.sys.mjs";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ok  " + m); } else { fail++; console.log("  FAIL " + m); } };

console.log("stats core tests");
const today = "2026-11-28";

ok(MS_PER_TRACKER === 50, "MS_PER_TRACKER is 50");
ok(dayKey(new Date(2026, 10, 28, 23, 59)) === "2026-11-28", "dayKey uses local date");
ok(dayKey(new Date(2026, 0, 5, 0, 0)) === "2026-01-05", "dayKey zero-pads");
{
  const d = lastDays(today, 7);
  ok(d.length === 7 && d[0] === "2026-11-22" && d[6] === "2026-11-28", "lastDays(7) spans the week ending today");
  ok(lastDays("2026-03-02", 3).join() === "2026-02-28,2026-03-01,2026-03-02", "lastDays crosses month boundary");
}
{ // record dedupes
  const s = emptyState();
  for (let i = 0; i < 4; i++) recordSite(s, "A", today);
  recordSite(s, "A", "2026-11-25");
  const c = counts(s, today);
  ok(c.week === 1 && c.all === 1, "record dedupes: same site many times = 1");
  ok(recordSite(s, "A", today) === true || recordSite(s, "A", today) === false, "recordSite returns boolean");
}
{ // across midnight
  const s = emptyState();
  recordSite(s, "A", "2026-11-27"); recordSite(s, "B", today); recordSite(s, "A", today);
  const c = counts(s, today);
  ok(c.week === 2 && c.all === 2 && s.sites.A === today, "record across midnight: lastSeen moves forward");
  recordSite(s, "A", "2026-11-20");
  ok(s.sites.A === today, "older day never moves lastSeen back");
}
{ // week window
  const s = emptyState();
  recordSite(s, "old", "2026-11-20"); recordSite(s, "new", today);
  const c = counts(s, today);
  ok(c.week === 1 && c.all === 2, "week window: 8-day-old site counts in all, not week");
}
{ // freeze keeps numbers
  const s = emptyState(); s.key = "k";
  recordSite(s, "A", today); recordSite(s, "B", "2026-11-24"); recordSite(s, "C", "2026-11-01");
  const before = counts(s, today);
  freeze(s);
  const after = counts(s, today);
  ok(before.week === 2 && before.all === 3, "pre-freeze counts");
  ok(after.week === 2 && after.all === 3, "freeze keeps numbers");
  ok(Object.keys(s.sites).length === 0 && s.key === null, "freeze drops hashes and key");
  freeze(s);
  const again = counts(s, today);
  ok(again.week === 2 && again.all === 3, "freeze is idempotent");
  recordSite(s, "A", today);
  ok(counts(s, today).all === 4 && counts(s, today).week === 3, "after freeze a revisit counts again");
  ok(s.since === "2026-11-01" || s.since === today, "since kept through freeze");
}
{ // frozen days age out
  const s = emptyState();
  recordSite(s, "A", "2026-11-23");
  freeze(s);
  ok(counts(s, today).week === 1, "frozen day inside window counts in week");
  ok(counts(s, "2026-12-01").week === 0 && counts(s, "2026-12-01").all === 1, "frozen day ages out of week on time");
  prune(s, "2026-12-01");
  ok(Object.keys(s.frozenDays).length === 1, "prune keeps frozenDays for 30 days (month view)");
  prune(s, "2026-12-23");
  ok(Object.keys(s.frozenDays).length === 0 && counts(s, "2026-12-23").all === 1, "prune drops frozenDays after 30 days, all unchanged");
}
{ // since
  const s = emptyState();
  ok(s.since === null, "empty since is null");
  recordSite(s, "A", "2026-11-26"); recordSite(s, "B", today);
  ok(s.since === "2026-11-26", "since set on first record");
}
{ // normalize garbage
  for (const raw of [null, undefined, "x", 5, [], { sites: 5 }, { frozenAll: -3 }, { frozenAll: "NaN", frozenDays: { a: "b" } }, { sites: { h: 7 } }]) {
    const s = normalize(raw);
    const c = counts(s, today);
    ok(Number.isFinite(c.week) && Number.isFinite(c.all) && c.week >= 0 && c.all >= 0 && s.version === 1,
       "normalize garbage: " + JSON.stringify(raw));
  }
  const good = emptyState(); good.key = "k"; recordSite(good, "A", today);
  const round = normalize(JSON.parse(JSON.stringify(good)));
  ok(counts(round, today).all === 1 && round.key === "k", "normalize keeps a valid state");
}
// formatting
ok(formatDuration(0) === "< 1 min", "formatDuration 0");
ok(formatDuration(30_000) === "< 1 min", "formatDuration 30s");
ok(formatDuration(720_000) === "≈ 12 min", "formatDuration 12 min");
ok(formatDuration(12_000_000) === "≈ 3 h 20 min", "formatDuration 3h20");
ok(formatDuration(90_000_000) === "≈ 25 h", "formatDuration 25h drops minutes");
ok(formatDuration(3_600_000) === "≈ 1 h", "formatDuration exactly 1 h");
ok(timeSavedMs(1000) === 50000, "timeSavedMs(1000) = 50000");

// ---- dashboard additions ----
ok(KINDS.join() === "tracker,cookie,fingerprinter,social,cryptominer", "KINDS order");
{ // daily sites
  const s = emptyState();
  recordSite(s, "A", today); recordSite(s, "A", today); recordSite(s, "B", today);
  ok(s.daily[today] === 2, "daily counts first visit per day");
  recordSite(s, "A", "2026-11-29");
  ok(s.daily["2026-11-29"] === 1 && s.daily[today] === 2, "daily: next day counts again");
  freeze(s);
  ok(s.daily[today] === 2 && s.daily["2026-11-29"] === 1, "daily survives freeze");
  s.daily["2026-10-01"] = 5; s.frozenDays["2026-10-20"] = 3; s.frozenDays["2026-11-05"] = 1;
  prune(s, "2026-11-29");
  ok(!("2026-10-01" in s.daily) && "2026-11-05" in s.frozenDays && !("2026-10-20" in s.frozenDays), "prune keeps daily 31 / frozenDays 30");
  ok(normalize({ daily: { x: 1, "2026-11-28": -2, "2026-11-27": 3 } }).daily["2026-11-27"] === 3 &&
     Object.keys(normalize({ daily: { x: 1, "2026-11-28": -2 } }).daily).length === 0, "normalize daily");
}
{ // month counts
  const s = emptyState();
  recordSite(s, "A", "2026-11-08"); recordSite(s, "B", today);
  ok(counts(s, today, 30).week === 2 && counts(s, today, 7).week === 1 && counts(s, today).week === 1, "counts month vs week");
}
ok(rangeDays("week", today).length === 7 && rangeDays("month", today).length === 30, "rangeDays week/month");
ok(rangeDays("all", today, "2026-11-25").join() === "2026-11-25,2026-11-26,2026-11-27,2026-11-28", "rangeDays all");
ok(rangeDays("all", today, null).join() === today, "rangeDays all without since");
{ // series week
  const ev = [
    { day: today, kind: "tracker", count: 5 }, { day: today, kind: "cookie", count: 2 },
    { day: "2026-11-25", kind: "fingerprinter", count: 1 }, { day: "2026-11-01", kind: "tracker", count: 99 },
  ];
  const r = buildSeries(ev, "week", today, "2026-11-01", { [today]: 4 });
  ok(r.buckets.length === 7 && r.buckets[6].key === today, "buildSeries week: 7 daily buckets ending today");
  ok(r.buckets[6].byKind.tracker === 5 && r.buckets[6].byKind.cookie === 2 && r.buckets[6].total === 7, "series sums per kind");
  ok(r.buckets[6].sites === 4 && r.buckets[0].sites === 0, "series sites from daily");
  ok(r.total === 8 && r.byKind.tracker === 5 && r.byKind.fingerprinter === 1, "series totals ignore out-of-range events");
  const m = buildSeries(ev, "month", today, "2026-11-01", {});
  ok(m.buckets.length === 30 && m.total === 107, "buildSeries month");
}
{ // all, weekly
  const ev = [{ day: "2026-11-01", kind: "tracker", count: 3 }, { day: today, kind: "social", count: 2 }];
  const r = buildSeries(ev, "all", today, "2026-11-01", {});
  ok(r.buckets.length === 4 && r.buckets[r.buckets.length - 1].to === today, "all ≤182 days buckets by week, last ends today");
  ok(r.buckets[0].from === "2026-11-01" && r.buckets[0].total === 3 && r.total === 5, "weekly bucket sums");
  ok(r.buckets.every(b => b.sites === null), "all buckets have no sites series");
}
{ // all, monthly
  const ev = [{ day: "2026-01-15", kind: "tracker", count: 3 }, { day: "2026-01-31", kind: "cookie", count: 1 }, { day: today, kind: "tracker", count: 2 }];
  const r = buildSeries(ev, "all", today, "2026-01-10", {});
  ok(r.buckets[0].key === "2026-01" && r.buckets[r.buckets.length - 1].key === "2026-11" && r.buckets.length === 11, "all > 182 days buckets by month");
  ok(r.buckets[0].total === 4 && r.buckets[0].byKind.cookie === 1 && r.total === 6, "monthly sums");
}
{ // empty
  const r = buildSeries([], "all", today, null, {});
  ok(r.buckets.length === 1 && r.total === 0 && KINDS.every(k => r.byKind[k] === 0), "empty series");
}
{ // highlights
  const days = rangeDays("week", today);
  const h = highlights([{ day: today, kind: "tracker", count: 5 }, { day: today, kind: "cookie", count: 4 }, { day: "2026-11-26", kind: "tracker", count: 6 }], days);
  ok(h.busiestDay.day === today && h.busiestDay.count === 9 && h.dailyAverage === 2, "highlights busiest + average");
  const e = highlights([], days);
  ok(e.busiestDay === null && e.dailyAverage === 0, "highlights empty");
}

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
