/* Cybrsoft Browser first-run setup.
 *
 * Runs as a privileged chrome:// page, so it applies choices directly through
 * the browser's own services (search service, prefs, add-on manager). Opened
 * in a normal web page or file:// it runs in PREVIEW mode and says so: nothing
 * is applied and nothing pretends to be.
 *
 * Every apply step reports success or the real error; nothing fails silently.
 */
"use strict";

const PRIVILEGED =
  typeof Services !== "undefined" && typeof ChromeUtils !== "undefined";

// Names must match the engines in Firefox's search config (DuckDuckGo, Google,
// Bing) or in distribution/policies.json SearchEngines.Add (Brave, Startpage).
const ENGINES = [
  { name: "DuckDuckGo", note: "Doesn't profile you or keep your search history." },
  { name: "Brave Search", note: "Independent index, privacy-focused." },
  { name: "Startpage", note: "Google results without the tracking." },
  { name: "Google", note: "Largest index. Collects search data." },
  { name: "Bing", note: "Microsoft's index. Collects search data." },
];

const PRIVACY = [
  { id: "strict", title: "Strict",
    note: "Strongest protection, including fingerprinting resistance. Some sites may break, windows are letterboxed and sites see a generic time zone.",
    tag: "Most private" },
  { id: "balanced", title: "Balanced",
    note: "Blocks trackers and isolates cookies, without the settings that break sites most often.",
    tag: "Recommended" },
  { id: "custom", title: "Custom",
    note: "Keep the current defaults and open the privacy settings so you can choose each protection.",
    tag: "" },
];

const THEMES = [
  { id: "system", title: "Match Windows", addon: "default-theme@mozilla.org" },
  { id: "light", title: "Light", addon: "firefox-compact-light@mozilla.org" },
  { id: "dark", title: "Dark", addon: "firefox-compact-dark@mozilla.org" },
];

const TABS = [
  { id: "horizontal", title: "Tabs on top" },
  { id: "vertical", title: "Tabs on the side" },
];

// Prefs owned by Firefox's tracking-protection category logic. Setting the
// category applies them; setting them individually would flip it to "custom".
// Prefix match, so ".pbmode" variants are covered too.
const CATEGORY_MANAGED = [
  "browser.contentblocking.category",
  "privacy.trackingprotection.",
  "network.cookie.cookieBehavior",
  "network.http.referer.disallowCrossSiteRelaxingDefault",
  "privacy.query_stripping.enabled",
  "privacy.fingerprintingProtection",
];

const state = {
  step: 0,
  engine: null,
  privacy: "balanced",
  theme: "system",
  tabs: "horizontal",
  available: new Set(ENGINES.map(e => e.name)),
  results: null,
  busy: false,
  searchBroken: false,
};

let SearchService = null;

/* ---------- tiny DOM helpers (no innerHTML) ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("data-") || k.startsWith("aria-") || k === "role") n.setAttribute(k, v);
    else n[k] = v;
  }
  for (const kid of kids) if (kid) n.append(kid);
  return n;
}

function option({ group, value, title, note, tag, checked, disabled }) {
  return el("button", {
    type: "button", class: "opt", role: "radio",
    "aria-checked": String(!!checked), disabled: !!disabled,
    "data-group": group, "data-value": value,
  },
    el("span", {},
      el("div", { class: "t", text: title }),
      note ? el("div", { class: "d", text: note }) : null),
    tag ? el("span", { class: "tag", text: tag }) : null);
}

function banner(text, isError) {
  const b = document.getElementById("banner");
  b.hidden = !text;
  b.textContent = text || "";
  b.classList.toggle("error", !!isError);
}

/* ---------- steps ---------- */
function stepSearch() {
  return [
    el("h2", { text: "Choose your search engine" }),
    el("p", { class: "lead", text: "Cybrsoft doesn't pick one for you. You can add others later in Settings → Search." }),
    el("div", { role: "radiogroup", "aria-label": "Search engine" },
      ...ENGINES.map(e => option({
        group: "engine", value: e.name, title: e.name,
        note: state.available.has(e.name) ? e.note : "Not available in this build.",
        checked: state.engine === e.name,
        disabled: !state.available.has(e.name),
      }))),
  ];
}

function stepPrivacy() {
  return [
    el("h2", { text: "How strict should privacy protection be?" }),
    el("p", { class: "lead", text: "Every level blocks telemetry, trackers and third-party cookies. You can fine-tune it later." }),
    el("div", { role: "radiogroup", "aria-label": "Privacy level" },
      ...PRIVACY.map(p => option({
        group: "privacy", value: p.id, title: p.title, note: p.note, tag: p.tag,
        checked: state.privacy === p.id,
      }))),
  ];
}

function stepLook() {
  return [
    el("h2", { text: "Appearance" }),
    el("p", { class: "lead", text: "Pick a theme and where your tabs go." }),
    el("div", { class: "label", text: "Theme" }),
    el("div", { class: "grid2", role: "radiogroup", "aria-label": "Theme" },
      ...THEMES.map(t => option({ group: "theme", value: t.id, title: t.title, checked: state.theme === t.id }))),
    el("div", { class: "label", text: "Tabs" }),
    el("div", { class: "grid2", role: "radiogroup", "aria-label": "Tab layout" },
      ...TABS.map(t => option({ group: "tabs", value: t.id, title: t.title, checked: state.tabs === t.id }))),
  ];
}

function stepDone() {
  const label = (list, id) => (list.find(x => x.id === id) || {}).title || "—";
  const rows = state.results || [
    { what: "Search engine", value: state.engine || "—" },
    { what: "Privacy", value: label(PRIVACY, state.privacy) },
    { what: "Theme", value: label(THEMES, state.theme) },
    { what: "Tabs", value: label(TABS, state.tabs) },
  ];
  return [
    el("h2", { text: state.results ? "Some settings could not be applied" : "Ready to go" }),
    el("p", { class: "lead", text: state.results
      ? "Everything else was applied. You can set the failed items yourself in Settings."
      : "Here's what will be set. Change any of it later in Settings." }),
    ...rows.map(r => el("div", { class: "sumrow" + (r.error ? " fail" : "") },
      el("span", { text: r.what }),
      el("b", { text: r.error ? `Failed: ${r.error}` : r.value }))),
  ];
}

const STEPS = [stepSearch, stepPrivacy, stepLook, stepDone];

function canNext() {
  return !state.busy && (state.step !== 0 || !!state.engine || state.searchBroken);
}

function render() {
  const dots = document.getElementById("dots");
  dots.replaceChildren(...STEPS.map((_, i) => el("div", { class: "dot" + (i <= state.step ? " on" : "") })));
  document.getElementById("body").replaceChildren(...STEPS[state.step]());
  document.getElementById("back").style.visibility = state.step === 0 || state.results ? "hidden" : "visible";
  const next = document.getElementById("next");
  const last = state.step === STEPS.length - 1;
  next.textContent = state.busy ? "Applying…" : state.results ? "Continue to browser" : last ? "Start browsing" : "Continue";
  next.disabled = !canNext();
}

/* ---------- applying choices ---------- */
function setPref(name, value) {
  if (Services.prefs.prefIsLocked(name)) {
    throw new Error(`${name} is locked by policy`);
  }
  switch (typeof value) {
    case "boolean": Services.prefs.setBoolPref(name, value); break;
    case "number": Services.prefs.setIntPref(name, value); break;
    case "string": Services.prefs.setStringPref(name, value); break;
    default: throw new Error(`unsupported value for ${name}`);
  }
}

async function applySearch() {
  if (state.searchBroken) throw new Error("search service unavailable");
  const engine = SearchService.getEngineByName(state.engine);
  if (!engine) throw new Error("engine not installed");
  const reason = SearchService.CHANGE_REASON ? SearchService.CHANGE_REASON.USER : "user";
  await SearchService.setDefault(engine, reason);
  await SearchService.setDefaultPrivate(engine, reason);
}

function applyPrivacy() {
  if (state.privacy === "custom") return;
  const bundle = (window.CB_PROFILES || {})[state.privacy];
  if (!bundle) throw new Error("privacy profile missing from this build");
  // Category first: Firefox then applies its own tracker/cookie prefs for it.
  setPref("browser.contentblocking.category", bundle["browser.contentblocking.category"] || "strict");
  for (const [name, value] of Object.entries(bundle)) {
    if (CATEGORY_MANAGED.some(p => name.startsWith(p))) continue;
    setPref(name, value);
  }
}

async function applyTheme() {
  const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
  const id = THEMES.find(t => t.id === state.theme).addon;
  const addon = await AddonManager.getAddonByID(id);
  if (!addon) throw new Error("theme not found");
  await addon.enable();
}

function applyTabs() {
  if (state.tabs === "vertical") {
    setPref("sidebar.revamp", true);
    setPref("sidebar.verticalTabs", true);
  } else {
    setPref("sidebar.verticalTabs", false);
  }
}

async function applyAll() {
  const label = (list, id) => list.find(x => x.id === id).title;
  const steps = [
    ["Search engine", state.engine, applySearch],
    ["Privacy", label(PRIVACY, state.privacy), applyPrivacy],
    ["Theme", label(THEMES, state.theme), applyTheme],
    ["Tabs", label(TABS, state.tabs), applyTabs],
  ];
  const results = [];
  for (const [what, value, fn] of steps) {
    try {
      await fn();
      results.push({ what, value });
    } catch (e) {
      console.error(`Cybrsoft setup: ${what} failed`, e);
      results.push({ what, value, error: (e && e.message) || String(e) });
    }
  }
  try { Services.prefs.setBoolPref("cybrsoft.firstrun.completed", true); } catch (e) { console.error(e); }
  return results;
}

function leave() {
  location.assign(state.privacy === "custom" ? "about:preferences#privacy" : "about:home");
}

async function go(dir) {
  if (state.busy) return;
  if (state.results) { leave(); return; }
  if (dir > 0 && !canNext()) return;
  if (dir > 0 && state.step === STEPS.length - 1) {
    if (!PRIVILEGED) {
      banner("Preview only: this copy of the page isn't running inside Cybrsoft Browser, so nothing was applied.", true);
      return;
    }
    state.busy = true; render();
    const results = await applyAll();
    state.busy = false;
    if (results.every(r => !r.error)) { leave(); return; }
    state.results = results;
    banner("Some settings could not be applied. Details below.", true);
    render();
    return;
  }
  state.step = Math.min(STEPS.length - 1, Math.max(0, state.step + dir));
  render();
}

/* ---------- events (delegated; no inline handlers) ---------- */
document.addEventListener("click", ev => {
  const opt = ev.target.closest(".opt");
  if (opt && !opt.disabled) {
    const { group, value } = opt.dataset;
    state[group] = value;
    if (group === "theme") {
      if (value === "system") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", value);
    }
    render();
    return;
  }
  const nav = ev.target.closest("[data-go]");
  if (nav) go(Number(nav.dataset.go));
});

async function init() {
  if (!PRIVILEGED) {
    banner("Preview mode: open in Cybrsoft Browser to apply these settings.", false);
    render();
    return;
  }
  try {
    ({ SearchService } = ChromeUtils.importESModule("moz-src:///toolkit/components/search/SearchService.sys.mjs"));
    await SearchService.init();
    state.available = new Set(ENGINES.map(e => e.name).filter(n => SearchService.getEngineByName(n)));
  } catch (e) {
    console.error("Cybrsoft setup: search service unavailable", e);
    // Let the user carry on with the other steps; the summary reports it.
    state.available = new Set();
    state.searchBroken = true;
    banner("The search service didn't load, so no engine can be chosen here. You can pick one later in Settings → Search.", true);
  }
  render();
}

init();
