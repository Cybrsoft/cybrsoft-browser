// Cybrsoft branding — branding-scoped preferences
// Loaded as part of the branding set. Keep identity/endpoint prefs here;
// behavioural/privacy prefs live in prefs/cybrsoft.js.

// Home page = the Cybrsoft new-tab page (branding/cybrsoft/newtab). New tabs
// are pointed at it by modules/CybrsoftStartup.sys.mjs.
pref("browser.startup.homepage", "chrome://cybrsoft/content/newtab.html");
pref("cybrsoft.newtab.statsRange", "week");

// Update endpoint is Cybrsoft's own signed-MAR server (placeholder; finalized
// with blocker B4). NEVER Mozilla's, never an unverified source.
// pref("app.update.url", "https://updates.cybrsoft.example/browser/%CHANNEL%/update.xml");

// No Mozilla telemetry/server identifiers are configured anywhere in this fork.

// First-run setup (branding/cybrsoft/firstrun): opened once on a new profile.
// Lets the user pick search engine, privacy level, theme and tab layout.
pref("startup.homepage_welcome_url", "chrome://cybrsoft/content/welcome.html");
pref("cybrsoft.firstrun.completed", false);
