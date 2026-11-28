/* Cybrsoft new tab.
 * Inside the browser (privileged chrome page) it reads real numbers from
 * modules/Stats.sys.mjs. Opened anywhere else it shows sample numbers marked
 * "preview". A number that couldn't be read shows "—", never a guess.
 */
"use strict";

const PRIVILEGED = typeof Services !== "undefined" && typeof ChromeUtils !== "undefined";
const RANGE_PREF = "cybrsoft.newtab.statsRange";
const PREVIEW = {
  week: { trackers: 1284, timeSavedText: "≈ 1 min", sites: 37, since: null },
  all: { trackers: 48902, timeSavedText: "≈ 41 min", sites: 812, since: "2026-01-01" },
};

const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat();
let range = "week";
let Stats = null;
let loadSeq = 0;

function readRange() {
  if (!PRIVILEGED) return range;
  try {
    const v = Services.prefs.getStringPref(RANGE_PREF, "week");
    return v === "all" ? "all" : "week";
  } catch (e) {
    console.error("Cybrsoft new tab: cannot read range pref", e);
    return "week";
  }
}

function saveRange() {
  if (!PRIVILEGED) return;
  try {
    Services.prefs.setStringPref(RANGE_PREF, range);
  } catch (e) {
    console.error("Cybrsoft new tab: cannot save range pref", e);
  }
}

function note(text) {
  $("note").hidden = !text;
  $("note").textContent = text || "";
}

function formatDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function render(s, preview) {
  const num = v => (typeof v === "number" && Number.isFinite(v) ? fmt.format(v) : "—");
  $("trackers").textContent = num(s.trackers);
  $("sites").textContent = num(s.sites);
  $("time").textContent = typeof s.timeSavedText === "string" ? s.timeSavedText : "—";

  const all = range === "all";
  $("range").setAttribute("aria-checked", String(all));
  $("lbl-week").classList.toggle("on", !all);
  $("lbl-all").classList.toggle("on", all);
  $("since").hidden = !(all && s.since);
  $("since").textContent = all && s.since ? `Since ${formatDay(s.since)}` : "";

  if (preview) note("Preview — open this page in Cybrsoft Browser to see your real numbers.");
  else if (s.trackers === null || s.sites === null) note("Stats unavailable right now.");
  else if (s.trackers === 0 && s.sites === 0) note("Start browsing — Cybrsoft counts what it blocks.");
  else note("");
}

async function load() {
  const seq = ++loadSeq;
  if (!PRIVILEGED) {
    render(PREVIEW[range], true);
    return;
  }
  let summary;
  try {
    if (!Stats) ({ Stats } = ChromeUtils.importESModule("chrome://cybrsoft/content/modules/Stats.sys.mjs"));
    summary = await Stats.getSummary(range);
  } catch (e) {
    console.error("Cybrsoft new tab: stats failed", e);
    summary = { trackers: null, timeSavedText: null, sites: null, since: null };
  }
  if (seq === loadSeq) render(summary, false);
}

$("range").addEventListener("click", () => {
  range = range === "all" ? "week" : "all";
  saveRange();
  load();
});

$("card").addEventListener("click", () => {
  if (PRIVILEGED) location.assign("about:protections");
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") load();
});

range = readRange();
load();
