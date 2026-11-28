// Tests for the new-tab stats core. Run: node branding/cybrsoft/modules/test.mjs
import {
  MS_PER_TRACKER, dayKey, lastDays, emptyState, normalize, recordSite,
  freeze, prune, counts, formatDuration, timeSavedMs,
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
  ok(Object.keys(s.frozenDays).length === 0 && counts(s, "2026-12-01").all === 1, "prune drops old frozenDays, all unchanged");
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

console.log(`${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
