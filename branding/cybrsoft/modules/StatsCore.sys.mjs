/* Cybrsoft new-tab stats: pure core.
 *
 * No Firefox globals: loaded by the browser (chrome://cybrsoft/content/modules/)
 * and by Node for tests (branding/cybrsoft/modules/test.mjs).
 *
 * State (persisted as cybrsoft-stats.json in the profile):
 *   version     1
 *   key         random per-profile hashing key (hex), or null after a history clear
 *   sites       { keyedHash: lastSeenDay }   — never site names
 *   frozenAll   distinct sites counted before the last history clear(s)
 *   frozenDays  { day: count } — dropped hashes by last-seen day, so they still
 *               age out of "this week" on time; kept for 7 days
 *   since       first day anything was counted
 *   daily       { day: count } — different sites first seen on that day (no
 *               identities; kept 31 days, survives history clears)
 * Days are local calendar days, "YYYY-MM-DD".
 */

export const MS_PER_TRACKER = 50;
export const KINDS = ["tracker", "cookie", "fingerprinter", "social", "cryptominer"];
const WEEK = 7;
const MONTH = 30;
const DAILY_KEEP = 31;
const MONTHLY_BUCKETS_AFTER = 182; // days in "all" before switching weeks -> months

const pad = n => String(n).padStart(2, "0");

export function dayKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parseDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12); // noon: immune to DST shifts
}

export function lastDays(today, n) {
  const base = parseDay(today);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    out.push(dayKey(d));
  }
  return out;
}

const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const count = v => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const isObj = v => v !== null && typeof v === "object" && !Array.isArray(v);

export function emptyState() {
  return { version: 1, key: null, sites: {}, frozenAll: 0, frozenDays: {}, since: null, daily: {} };
}

/** Turn anything read from disk into a valid state (garbage → empty/clamped). */
export function normalize(raw) {
  const s = emptyState();
  if (!isObj(raw)) return s;
  if (typeof raw.key === "string" && raw.key) s.key = raw.key;
  if (isObj(raw.sites)) {
    for (const [h, day] of Object.entries(raw.sites)) if (isDay(day)) s.sites[h] = day;
  }
  s.frozenAll = count(raw.frozenAll);
  if (isObj(raw.frozenDays)) {
    for (const [day, n] of Object.entries(raw.frozenDays)) if (isDay(day) && count(n)) s.frozenDays[day] = count(n);
  }
  if (isDay(raw.since)) s.since = raw.since;
  if (isObj(raw.daily)) {
    for (const [day, n] of Object.entries(raw.daily)) if (isDay(day) && count(n)) s.daily[day] = count(n);
  }
  return s;
}

/** Count `hash` as seen on `day`. Returns true if the state changed. */
export function recordSite(state, hash, day) {
  let changed = false;
  const prev = state.sites[hash];
  if (prev === undefined || prev < day) {
    state.sites[hash] = day;
    state.daily[day] = (state.daily[day] || 0) + 1;
    changed = true;
  }
  if (state.since === null || day < state.since) {
    state.since = day;
    changed = true;
  }
  return changed;
}

/** History was cleared: keep the numbers as plain counts, forget the hashes and key. */
export function freeze(state) {
  for (const day of Object.values(state.sites)) {
    state.frozenAll += 1;
    state.frozenDays[day] = (state.frozenDays[day] || 0) + 1;
  }
  state.sites = {};
  state.key = null;
}

/** Drop frozen per-day counts that can no longer affect "this week". */
export function prune(state, today) {
  const keep = new Set(lastDays(today, MONTH));
  for (const day of Object.keys(state.frozenDays)) if (!keep.has(day)) delete state.frozenDays[day];
  const keepDaily = new Set(lastDays(today, DAILY_KEEP));
  for (const day of Object.keys(state.daily)) if (!keepDaily.has(day)) delete state.daily[day];
}

/** `week` = different sites in the last `days` days (7 = this week, 30 = month). */
export function counts(state, today, days = WEEK) {
  const week = new Set(lastDays(today, days));
  let w = 0;
  for (const day of Object.values(state.sites)) if (week.has(day)) w++;
  for (const [day, n] of Object.entries(state.frozenDays)) if (week.has(day)) w += n;
  return { week: w, all: Object.keys(state.sites).length + state.frozenAll };
}

export function timeSavedMs(trackers) {
  return count(trackers) * MS_PER_TRACKER;
}

export function formatDuration(ms) {
  if (count(ms) < 60000) return "< 1 min";
  const totalMin = Math.round(count(ms) / 60000);
  if (totalMin < 60) return `≈ ${totalMin} min`;
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  if (h >= 24 || m === 0) return `≈ ${h} h`;
  return `≈ ${h} h ${m} min`;
}

/* ---------- dashboard ---------- */

const zeroKinds = () => Object.fromEntries(KINDS.map(k => [k, 0]));
const kindOf = k => (KINDS.includes(k) ? k : "tracker");

/** Days covered by a dashboard range, oldest first. */
export function rangeDays(range, today, since = null) {
  if (range === "week") return lastDays(today, WEEK);
  if (range === "month") return lastDays(today, MONTH);
  if (!isDay(since) || since >= today) return [today];
  const out = [];
  const d = parseDay(since), end = parseDay(today);
  while (d <= end) { out.push(dayKey(d)); d.setDate(d.getDate() + 1); }
  return out;
}

function perDayTotals(events, days) {
  const inRange = new Set(days);
  const map = new Map(days.map(d => [d, zeroKinds()]));
  for (const e of events) {
    if (!inRange.has(e.day)) continue;
    map.get(e.day)[kindOf(e.kind)] += count(e.count);
  }
  return map;
}

function bucket(key, from, to, dayList, perDay, sites) {
  const byKind = zeroKinds();
  for (const d of dayList) for (const k of KINDS) byKind[k] += perDay.get(d)[k];
  return { key, from, to, byKind, total: KINDS.reduce((n, k) => n + byKind[k], 0), sites };
}

/**
 * Chart series for a range. events: [{day, kind, count}] (unknown kinds count
 * as "tracker"). Week/Month: one bucket per day, with sites from `daily`.
 * All: 7-day buckets ending today, or calendar months beyond 182 days; no sites.
 */
export function buildSeries(events, range, today, since, daily = {}) {
  const days = rangeDays(range, today, since);
  const perDay = perDayTotals(events, days);
  let buckets;
  if (range !== "all") {
    buckets = days.map(d => bucket(d, d, d, [d], perDay, count(daily[d])));
  } else if (days.length <= MONTHLY_BUCKETS_AFTER) {
    buckets = [];
    for (let end = days.length; end > 0; end -= WEEK) {
      const chunk = days.slice(Math.max(0, end - WEEK), end);
      buckets.unshift(bucket(chunk[0], chunk[0], chunk[chunk.length - 1], chunk, perDay, null));
    }
  } else {
    const byMonth = new Map();
    for (const d of days) {
      const m = d.slice(0, 7);
      if (!byMonth.has(m)) byMonth.set(m, []);
      byMonth.get(m).push(d);
    }
    buckets = [...byMonth].map(([m, list]) => bucket(m, list[0], list[list.length - 1], list, perDay, null));
  }
  const byKind = zeroKinds();
  for (const b of buckets) for (const k of KINDS) byKind[k] += b.byKind[k];
  return { buckets, byKind, total: KINDS.reduce((n, k) => n + byKind[k], 0) };
}

/** Busiest day and daily average (rounded) over `days`. */
export function highlights(events, days) {
  const perDay = perDayTotals(events, days);
  let busiestDay = null, total = 0;
  for (const [day, kinds] of perDay) {
    const n = KINDS.reduce((a, k) => a + kinds[k], 0);
    total += n;
    if (n > 0 && (!busiestDay || n > busiestDay.count)) busiestDay = { day, count: n };
  }
  return { busiestDay, dailyAverage: days.length ? Math.round(total / days.length) : 0 };
}
