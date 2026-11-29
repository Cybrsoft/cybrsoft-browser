/* Cybrsoft "sites protected" counter.
 *
 * Counts each *different* site (base domain) where Cybrsoft blocked something
 * on a top-level page in a normal window. Private windows are never counted.
 *
 * Privacy: no site names are stored. Each site is kept as SHA-256(key:site)
 * with a random per-profile key, mapped to the last local day it was seen.
 * When the user clears history, the hashes and key are deleted; the numbers
 * are kept as plain counts (StatsCore.freeze). File: <profile>/cybrsoft-stats.json
 */
import {
  dayKey, emptyState, normalize, recordSite, freeze, prune, counts,
} from "./StatsCore.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  DeferredTask: "resource://gre/modules/DeferredTask.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  PrivateBrowsingUtils: "resource://gre/modules/PrivateBrowsingUtils.sys.mjs",
});

const SAVE_DELAY_MS = 5000;
const FILE_NAME = "cybrsoft-stats.json";

function blockedMask() {
  const W = Ci.nsIWebProgressListener;
  let mask = 0;
  for (const name of [
    "STATE_BLOCKED_TRACKING_CONTENT",
    "STATE_BLOCKED_FINGERPRINTING_CONTENT",
    "STATE_BLOCKED_CRYPTOMINING_CONTENT",
    "STATE_BLOCKED_SOCIALTRACKING_CONTENT",
    "STATE_BLOCKED_EMAILTRACKING_CONTENT",
    "STATE_BLOCKED_SUSPICIOUS_FINGERPRINTING",
    "STATE_COOKIES_BLOCKED_TRACKER",
    "STATE_COOKIES_BLOCKED_SOCIALTRACKER",
  ]) {
    if (typeof W[name] === "number") mask |= W[name];
  }
  return mask;
}

function randomKey() {
  let bytes;
  if (globalThis.crypto?.getRandomValues) {
    bytes = globalThis.crypto.getRandomValues(new Uint8Array(32));
  } else {
    bytes = Cc["@mozilla.org/security/random-generator;1"]
      .getService(Ci.nsIRandomGenerator).generateRandomBytes(32);
  }
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

function sha256hex(str) {
  const h = Cc["@mozilla.org/security/hash;1"].createInstance(Ci.nsICryptoHash);
  h.init(Ci.nsICryptoHash.SHA256);
  const data = new TextEncoder().encode(str);
  h.update(data, data.length);
  const bin = h.finish(false);
  let hex = "";
  for (let i = 0; i < bin.length; i++) hex += bin.charCodeAt(i).toString(16).padStart(2, "0");
  return hex;
}

function siteOf(uri) {
  if (!uri || (uri.scheme !== "http" && uri.scheme !== "https")) return null;
  try {
    return Services.eTLD.getBaseDomain(uri);
  } catch {
    return uri.host || null;
  }
}

export const SiteCounter = {
  _state: null,
  _ready: null,
  _saver: null,
  _mask: 0,
  _started: false,

  get _path() {
    return PathUtils.join(PathUtils.profileDir, FILE_NAME);
  },

  /** Start counting. Safe to call more than once. */
  init() {
    if (this._started) return this._ready;
    this._started = true;
    this._mask = blockedMask();
    this._ready = this._load();
    Services.obs.addObserver(this, "browser-delayed-startup-finished");
    Services.obs.addObserver(this, "sanitizer-sanitization-complete");
    try {
      lazy.PlacesUtils.observers.addListener(
        ["history-cleared", "page-removed"],
        events => this._onPlacesEvents(events)
      );
    } catch (e) {
      console.error("Cybrsoft stats: cannot watch history removal", e);
    }
    try {
      IOUtils.profileBeforeChange.addBlocker("Cybrsoft stats: save", () => this._saver?.finalize());
    } catch (e) {
      console.error("Cybrsoft stats: no shutdown blocker", e);
    }
    return this._ready;
  },

  async _load() {
    let raw = null;
    try {
      raw = await IOUtils.readJSON(this._path);
    } catch (e) {
      if (e?.name !== "NotFoundError") {
        console.error("Cybrsoft stats: unreadable stats file, starting from zero", e);
      }
    }
    this._state = normalize(raw);
    if (!this._state.key) this._state.key = randomKey();
    prune(this._state, dayKey(new Date()));
  },

  async _whenReady() {
    if (!this._ready) this._ready = this._load();
    await this._ready;
  },

  _scheduleSave() {
    if (!this._saver) this._saver = new lazy.DeferredTask(() => this._saveNow(), SAVE_DELAY_MS);
    this._saver.arm();
  },

  async _saveNow() {
    await this._whenReady();
    try {
      await IOUtils.writeJSON(this._path, this._state, { tmpPath: this._path + ".tmp" });
    } catch (e) {
      console.error("Cybrsoft stats: could not save", e);
    }
  },

  async record(site) {
    await this._whenReady();
    const today = dayKey(new Date());
    if (!this._state.key) this._state.key = randomKey();
    const changed = recordSite(this._state, sha256hex(this._state.key + ":" + site), today);
    prune(this._state, today);
    if (changed) this._scheduleSave();
  },

  async onHistoryCleared() {
    await this._whenReady();
    freeze(this._state);
    this._state.key = randomKey();
    await this._saveNow();
  },

  /** `week` = different sites in the last `days` days (7 or 30). */
  async counts(days = 7) {
    await this._whenReady();
    return { ...counts(this._state, dayKey(new Date()), days), since: this._state.since };
  },

  /** Different sites first seen per day (last 31 days), a copy. */
  async daily() {
    await this._whenReady();
    return { ...this._state.daily };
  },

  _attach(win) {
    try {
      if (lazy.PrivateBrowsingUtils.isWindowPrivate(win)) return;
      win.gBrowser.addTabsProgressListener({
        onContentBlockingEvent: (browser, webProgress, request, event) =>
          this._handleEvent(win, browser, webProgress, event),
      });
    } catch (e) {
      console.error("Cybrsoft stats: cannot watch window", e);
    }
  },

  _handleEvent(win, browser, webProgress, event) {
    if (!webProgress?.isTopLevel || !(event & this._mask)) return;
    const site = siteOf(browser?.currentURI);
    if (site) this.record(site).catch(e => console.error("Cybrsoft stats: record failed", e));
  },

  _onPlacesEvents(events) {
    const cleared = events.some(e =>
      e.type === "history-cleared" ||
      (e.type === "page-removed" && e.reason !== (e.REASON_EXPIRED ?? 1)));
    if (cleared) this.onHistoryCleared().catch(e => console.error("Cybrsoft stats: clear failed", e));
  },

  observe(subject, topic) {
    if (topic === "browser-delayed-startup-finished") this._attach(subject);
    else if (topic === "sanitizer-sanitization-complete") {
      this.onHistoryCleared().catch(e => console.error("Cybrsoft stats: clear failed", e));
    }
  },

  /** Test seam: forget in-memory state so _load() runs again. */
  _reset() {
    this._state = null;
    this._ready = null;
  },
};
