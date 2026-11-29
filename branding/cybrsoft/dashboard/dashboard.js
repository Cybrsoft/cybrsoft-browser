/* Cybrsoft privacy dashboard (about:protections).
 * Inside the browser it reads real data from modules/Stats.sys.mjs
 * getDashboard(). Anywhere else it shows sample data marked "preview".
 * A part that couldn't be read shows "—" or "unavailable", never a guess.
 */
"use strict";

const PRIVILEGED = typeof Services !== "undefined" && typeof ChromeUtils !== "undefined";
const RANGE_PREF = "cybrsoft.dashboard.range";
const RANGES = ["week", "month", "all"];
const KINDS = [
  { id: "tracker", label: "Trackers", desc: "Scripts and requests that follow you from site to site." },
  { id: "cookie", label: "Tracking cookies", desc: "Cookies set by trackers to recognise you on other sites." },
  { id: "fingerprinter", label: "Fingerprinters", desc: "Scripts that identify your browser from its settings and hardware." },
  { id: "social", label: "Social trackers", desc: "Social-media buttons and embeds that track you while you browse." },
  { id: "cryptominer", label: "Cryptominers", desc: "Scripts that secretly use your computer to mine cryptocurrency." },
];

const $ = id => document.getElementById(id);
const nf = new Intl.NumberFormat();
const num = v => (typeof v === "number" && Number.isFinite(v) ? nf.format(v) : "—");
const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("data-") || k.startsWith("aria-") || k === "role" || k === "href" || k === "tabindex") n.setAttribute(k, v);
    else if (k === "style") n.style.cssText = v;
    else n[k] = v;
  }
  for (const kid of kids) if (kid !== null && kid !== undefined) n.append(kid);
  return n;
};
const swatch = kind => el("span", { class: "sw", style: `background: var(--k-${kind})` });

let range = "week";
let Stats = null;
let data = null;
let seq = 0;

/* ---------- dates ---------- */
function parseDay(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d || 1);
}
const fmtDay = (day, opts) => parseDay(day).toLocaleDateString(undefined, opts);
function bucketKind(b) {
  if (b.key.length === 7) return "month";
  return b.from === b.to ? "day" : "week";
}
function bucketTitle(b) {
  const k = bucketKind(b);
  if (k === "month") return fmtDay(b.key, { month: "long", year: "numeric" });
  if (k === "week") return `${fmtDay(b.from, { day: "numeric", month: "short" })} – ${fmtDay(b.to, { day: "numeric", month: "short" })}`;
  return fmtDay(b.key, { weekday: "short", day: "numeric", month: "short" });
}
function bucketShort(b, count) {
  const k = bucketKind(b);
  if (k === "month") return fmtDay(b.key, { month: "short" });
  if (k === "week") return fmtDay(b.from, { day: "numeric", month: "short" });
  return count <= 7 ? fmtDay(b.key, { weekday: "short" }) : fmtDay(b.key, { day: "numeric" });
}

/* ---------- prefs ---------- */
function readRange() {
  if (!PRIVILEGED) return range;
  try {
    const v = Services.prefs.getStringPref(RANGE_PREF, "week");
    return RANGES.includes(v) ? v : "week";
  } catch (e) {
    console.error("Cybrsoft dashboard: cannot read range pref", e);
    return "week";
  }
}
function saveRange() {
  if (!PRIVILEGED) return;
  try { Services.prefs.setStringPref(RANGE_PREF, range); } catch (e) { console.error("Cybrsoft dashboard: cannot save range", e); }
}

/* ---------- preview data (outside the browser only) ---------- */
function previewData(r) {
  const n = r === "week" ? 7 : r === "month" ? 30 : 9;
  const buckets = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - (r === "all" ? i * 7 : i));
    const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const f = r === "all" ? 7 : 1;
    const byKind = { tracker: (40 + ((i * 37) % 60)) * f, cookie: (12 + ((i * 13) % 20)) * f, fingerprinter: ((i * 7) % 6) * f, social: (3 + (i % 4)) * f, cryptominer: (i % 5 === 0 ? 1 : 0) * f };
    const to = r === "all" ? (() => { const e = new Date(d); e.setDate(e.getDate() + 6); return e; })() : d;
    const toDay = `${to.getFullYear()}-${String(to.getMonth() + 1).padStart(2, "0")}-${String(to.getDate()).padStart(2, "0")}`;
    buckets.push({ key: day, from: day, to: toDay, byKind, total: Object.values(byKind).reduce((a, b) => a + b, 0), sites: r === "all" ? null : 6 + (i % 9) });
  }
  const byKind = Object.fromEntries(KINDS.map(k => [k.id, buckets.reduce((a, b) => a + b.byKind[k.id], 0)]));
  const total = Object.values(byKind).reduce((a, b) => a + b, 0);
  const busiest = buckets.reduce((a, b) => (b.total > a.total ? b : a));
  return {
    range: r,
    headline: { trackers: total, timeSavedText: `≈ ${Math.max(1, Math.round(total * 50 / 60000))} min`, sites: r === "all" ? 412 : r === "month" ? 128 : 37 },
    series: { buckets, byKind, total },
    highlights: { busiestDay: { day: busiest.key, count: busiest.total }, dailyAverage: Math.round(total / (r === "all" ? n * 7 : n)) },
    since: buckets[0].key,
    protections: [
      { id: "tracking", label: "Tracking protection", on: true, detail: "Strict", link: "about:preferences#privacy" },
      { id: "https", label: "HTTPS-only mode", on: true, detail: "On", link: "about:preferences#privacy" },
      { id: "dns", label: "Encrypted DNS", on: true, detail: "On", link: "about:preferences#privacy" },
      { id: "fingerprinting", label: "Fingerprinting protection", on: true, detail: "On", link: "about:preferences#privacy" },
      { id: "ublock", label: "uBlock Origin", on: true, detail: "On", link: "about:addons" },
      { id: "cookiebanners", label: "Cookie banner rejection", on: true, detail: "On", link: "about:preferences#privacy" },
    ],
  };
}

/* ---------- render ---------- */
function renderRanges() {
  for (const b of document.querySelectorAll("[data-range]")) {
    const on = b.dataset.range === range;
    b.setAttribute("aria-checked", String(on));
    b.tabIndex = on ? 0 : -1;
  }
}

function renderHeadline(h) {
  $("h-trackers").textContent = num(h.trackers);
  $("h-time").textContent = typeof h.timeSavedText === "string" ? h.timeSavedText : "—";
  $("h-sites").textContent = num(h.sites);
}

function renderChart(series) {
  const chart = $("chart");
  hideTip();
  $("legend").replaceChildren(...KINDS.map(k => el("li", {}, swatch(k.id), k.label)));
  if (!series) {
    $("chart-title").textContent = "Blocked over time";
    chart.replaceChildren(el("p", { class: "empty", text: "Chart unavailable right now." }));
    $("table-toggle").hidden = true;
    $("data-table").hidden = true;
    return;
  }
  const buckets = series.buckets;
  const kind = buckets.length ? bucketKind(buckets[0]) : "day";
  $("chart-title").textContent = kind === "month" ? "Blocked per month" : kind === "week" ? "Blocked per week" : "Blocked per day";
  const max = Math.max(1, ...buckets.map(b => b.total));
  const plot = el("div", { class: "plot" });
  buckets.forEach((b, i) => {
    const segs = KINDS.filter(k => b.byKind[k.id] > 0);
    const bar = el("div", {
      class: "bar", tabindex: "0", "data-i": String(i),
      "aria-label": `${bucketTitle(b)}: ${num(b.total)} blocked` +
        KINDS.map(k => `, ${k.label} ${num(b.byKind[k.id])}`).join("") +
        (b.sites !== null && b.sites !== undefined ? `, sites protected ${num(b.sites)}` : ""),
    });
    segs.forEach((k, j) => {
      bar.append(el("div", {
        class: "seg" + (j === segs.length - 1 ? " top" : ""),
        style: `height: calc(${(b.byKind[k.id] / max) * 100}% - 2px); min-height: 2px; background: var(--k-${k.id})`,
      }));
    });
    plot.append(bar);
  });
  const step = Math.ceil(buckets.length / 8);
  const xl = el("div", { class: "xlabels", "aria-hidden": "true" },
    ...buckets.map((b, i) => el("span", { text: (i % step === 0 || i === buckets.length - 1) && (buckets.length - 1 - i >= step || i === buckets.length - 1 || step === 1) ? bucketShort(b, buckets.length) : "" })));
  chart.replaceChildren(plot, xl);
  renderTable(buckets);
}

function renderTable(buckets) {
  const hasSites = buckets.some(b => b.sites !== null && b.sites !== undefined);
  const head = el("tr", {}, el("th", { text: "Period" }), ...KINDS.map(k => el("th", { text: k.label })), el("th", { text: "Total" }),
    hasSites ? el("th", { text: "Sites protected" }) : null);
  const rows = buckets.map(b => el("tr", {}, el("td", { text: bucketTitle(b) }), ...KINDS.map(k => el("td", { text: num(b.byKind[k.id]) })),
    el("td", { text: num(b.total) }), hasSites ? el("td", { text: num(b.sites) }) : null));
  $("data-table").replaceChildren(el("thead", {}, head), el("tbody", {}, ...rows));
  $("table-toggle").hidden = false;
}

function showTip(bar) {
  if (!data?.series) return;
  const b = data.series.buckets[Number(bar.dataset.i)];
  const tip = $("tooltip");
  const rows = KINDS.map(k => el("div", { class: "t-row" }, el("span", {}, swatch(k.id), k.label), el("span", { text: num(b.byKind[k.id]) })));
  const extra = [el("div", { class: "t-sep" }), el("div", { class: "t-row" }, el("span", { text: "Total blocked" }), el("span", { text: num(b.total) }))];
  if (b.sites !== null && b.sites !== undefined) extra.push(el("div", { class: "t-row" }, el("span", { text: "Sites protected" }), el("span", { text: num(b.sites) })));
  tip.replaceChildren(el("div", { class: "t-head", text: bucketTitle(b) }), ...rows, ...extra);
  tip.hidden = false;
  const card = tip.offsetParent.getBoundingClientRect();
  const r = bar.getBoundingClientRect();
  let left = r.left - card.left + r.width / 2 - tip.offsetWidth / 2;
  left = Math.max(8, Math.min(left, card.width - tip.offsetWidth - 8));
  tip.style.left = `${left}px`;
  tip.style.top = `${Math.max(8, r.top - card.top - tip.offsetHeight + 40)}px`;
}
function hideTip() { $("tooltip").hidden = true; }

function renderKinds(series) {
  $("kinds").replaceChildren(...KINDS.map(k => el("li", {},
    swatch(k.id),
    el("span", { class: "k-label", text: k.label }),
    el("span", { class: "k-num", text: series ? num(series.byKind[k.id]) : "—" }),
    el("span", { class: "k-desc", text: k.desc }))));
}

function renderHighlights(h, since) {
  const dl = $("highlights");
  const items = [];
  if (!h) {
    items.push(el("dd", { class: "empty", text: "Highlights unavailable right now." }));
  } else {
    if (h.busiestDay) {
      items.push(el("dt", { text: "Busiest day" }),
        el("dd", { text: `${fmtDay(h.busiestDay.day, { weekday: "short", day: "numeric", month: "short" })} · ${num(h.busiestDay.count)}` }));
    } else {
      items.push(el("dd", { class: "empty", text: "Nothing blocked yet in this period." }));
    }
    items.push(el("dt", { text: "Daily average" }), el("dd", { text: num(h.dailyAverage) }));
  }
  if (range === "all" && since) {
    items.push(el("dt", { text: "Counting since" }), el("dd", { text: fmtDay(since, { day: "numeric", month: "short", year: "numeric" }) }));
  }
  dl.replaceChildren(...items);
}

function renderProtections(list) {
  $("protections").replaceChildren(...(list || []).map(p => {
    const state = p.on === true ? "on" : p.on === false ? "off" : "unknown";
    const icon = state === "on" ? "✓" : state === "off" ? "✕" : "?";
    const linkText = p.id === "ublock" ? "Add-ons" : state === "off" ? "Turn on" : "Settings";
    return el("li", { "data-id": p.id },
      el("span", { class: `state ${state}`, "aria-hidden": "true", text: icon }),
      el("span", { class: "p-label", text: p.label }),
      el("span", { class: "p-detail" + (state === "off" ? " off" : ""), text: p.detail }),
      el("a", { href: p.link, text: linkText, "aria-label": `${linkText}: ${p.label}` }));
  }));
}

function render(d, preview) {
  data = d;
  renderRanges();
  renderHeadline(d.headline || {});
  renderChart(d.series);
  renderKinds(d.series);
  renderHighlights(d.highlights, d.since);
  renderProtections(d.protections);
  const notice = $("notice");
  notice.hidden = false;
  if (preview) notice.textContent = "Preview with sample numbers. Open about:protections in Cybrsoft Browser to see yours.";
  else if (!d.series || d.headline?.sites === null) notice.textContent = "Some numbers couldn't be read right now.";
  else notice.hidden = true;
  document.body.dataset.state = "ready";
}

async function load() {
  const mine = ++seq;
  document.body.dataset.state = "loading";
  if (!PRIVILEGED) { render(previewData(range), true); return; }
  let d;
  try {
    if (!Stats) ({ Stats } = ChromeUtils.importESModule("chrome://cybrsoft/content/modules/Stats.sys.mjs"));
    d = await Stats.getDashboard(range);
  } catch (e) {
    console.error("Cybrsoft dashboard: failed to load", e);
    d = { range, headline: {}, series: null, highlights: null, since: null, protections: [] };
  }
  if (mine === seq) render(d, false);
}

/* ---------- events ---------- */
function setRange(r, focus) {
  if (!RANGES.includes(r) || r === range) return;
  range = r;
  saveRange();
  renderRanges();
  if (focus) document.querySelector(`[data-range="${r}"]`).focus();
  load();
}
document.querySelector(".ranges").addEventListener("click", e => {
  const b = e.target.closest("[data-range]");
  if (b) setRange(b.dataset.range, false);
});
document.querySelector(".ranges").addEventListener("keydown", e => {
  const i = RANGES.indexOf(range);
  if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); setRange(RANGES[(i + 1) % RANGES.length], true); }
  if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); setRange(RANGES[(i + RANGES.length - 1) % RANGES.length], true); }
});
$("chart").addEventListener("mouseover", e => { const b = e.target.closest(".bar"); if (b) showTip(b); });
$("chart").addEventListener("mouseleave", hideTip);
$("chart").addEventListener("focusin", e => { const b = e.target.closest(".bar"); if (b) showTip(b); });
$("chart").addEventListener("focusout", hideTip);
$("table-toggle").addEventListener("click", () => {
  const t = $("data-table");
  t.hidden = !t.hidden;
  $("table-toggle").setAttribute("aria-expanded", String(!t.hidden));
  $("table-toggle").textContent = t.hidden ? "Show as table" : "Hide table";
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });

range = readRange();
renderRanges();
load();
