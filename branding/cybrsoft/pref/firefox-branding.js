// Cybrsoft branding — branding-scoped preferences
// Loaded as part of the branding set. Keep identity/endpoint prefs here;
// behavioural/privacy prefs live in prefs/cybrsoft.js.

// Home page = the Cybrsoft new-tab page (branding/cybrsoft/newtab). New tabs
// are pointed at it by modules/CybrsoftStartup.sys.mjs.
pref("browser.startup.homepage", "chrome://cybrsoft/content/newtab.html");
pref("cybrsoft.newtab.statsRange", "week");

// Updates: Cybrsoft's own feed. The updater only accepts MARs signed with
// Cybrsoft's key (branding/cybrsoft/update-certs, docs/UPDATES.md); never
// Mozilla's. The feed holds no per-user data and the request carries no ID.
pref("app.update.url", "https://raw.githubusercontent.com/Cybrsoft/cybrsoft-browser/main/updates/release/update.xml");

// No Mozilla telemetry/server identifiers are configured anywhere in this fork.

// First-run setup (branding/cybrsoft/firstrun): opened once on a new profile.
// Lets the user pick search engine, privacy level, theme and tab layout.
pref("startup.homepage_welcome_url", "chrome://cybrsoft/content/welcome.html");
pref("cybrsoft.firstrun.completed", false);
