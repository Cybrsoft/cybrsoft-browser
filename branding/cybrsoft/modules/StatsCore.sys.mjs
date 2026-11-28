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
 * Days are local calendar days, "YYYY-MM-DD".
 */

export const MS_PER_TRACKER = 50;
const WEEK = 7;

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
  return { version: 1, key: null, sites: {}, frozenAll: 0, frozenDays: {}, since: null };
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
  return s;
}

/** Count `hash` as seen on `day`. Returns true if the state changed. */
export function recordSite(state, hash, day) {
  let changed = false;
  const prev = state.sites[hash];
  if (prev === undefined || prev < day) {
    state.sites[hash] = day;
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
  const keep = new Set(lastDays(today, WEEK));
  for (const day of Object.keys(state.frozenDays)) if (!keep.has(day)) delete state.frozenDays[day];
}

export function counts(state, today) {
  const week = new Set(lastDays(today, WEEK));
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
