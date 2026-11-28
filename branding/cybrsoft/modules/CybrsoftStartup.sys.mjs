/* Cybrsoft startup module.
 *
 * Registered in the cybrsoft chrome manifest:
 *   category browser-before-ui-startup chrome://cybrsoft/content/modules/CybrsoftStartup.sys.mjs CybrsoftStartup.init
 * Firefox calls it like its own startup modules: no source patch needed.
 * `init` may be called unbound, so nothing here relies on `this`.
 */
import { SiteCounter } from "./SiteCounter.sys.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AboutNewTab: "resource:///modules/AboutNewTab.sys.mjs",
});

export const NEWTAB_URL = "chrome://cybrsoft/content/newtab.html";
const PREF_NEWTAB_ENABLED = "browser.newtabpage.enabled";

function applyNewTab() {
  // "Blank page" in Settings → Home sets this pref to false; respect it.
  const enabled = Services.prefs.getBoolPref(PREF_NEWTAB_ENABLED, true);
  lazy.AboutNewTab.newTabURL = enabled ? NEWTAB_URL : "about:blank";
}

const prefObserver = {
  observe(subject, topic, data) {
    if (topic === "nsPref:changed" && data === PREF_NEWTAB_ENABLED) {
      try {
        applyNewTab();
      } catch (e) {
        console.error("Cybrsoft: could not update the new-tab page", e);
      }
    }
  },
};

export const CybrsoftStartup = {
  init() {
    try {
      applyNewTab();
      Services.prefs.addObserver(PREF_NEWTAB_ENABLED, prefObserver);
    } catch (e) {
      console.error("Cybrsoft: could not set the new-tab page", e);
    }
    try {
      SiteCounter.init();
    } catch (e) {
      console.error("Cybrsoft: could not start the site counter", e);
    }
  },
};
