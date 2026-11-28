# Cybrsoft new-tab page — design

## Intent
The owner still uses Zen day to day; Cybrsoft has to become the browser they
*want* to open. The new tab is seen constantly, and right now it's Firefox's.
It should be **clean, minimal, Cybrsoft-branded, and a small window onto the
privacy dashboard**: proof, every time you open a tab, that the browser is
working for you.

## Goals
- New tabs and the home page show a Cybrsoft page: logo + wordmark, and three
  stats. Nothing else.
- The three stats, each clearly labelled:
  1. **Trackers blocked by Cybrsoft**: real, from Firefox's tracking database.
  2. **Estimated time saved**: derived from (1), always marked as an estimate,
     with the assumption stated in a tooltip.
  3. **Sites protected**: real, counted by our own code (Firefox records no
     sites).
- Range: **this week by default**, a small slide toggle switches to **all
  time**. The choice is remembered.
- Works in light and dark, at any window size, without network access.

## Non-goals
Search box, shortcuts/top sites, news, wallpapers, widgets. The full privacy
dashboard (separate project). Counting what uBlock Origin blocks (it exposes no
counts to the browser).

## Anti-goals
- Any number that isn't backed by real data or isn't labelled as an estimate.
- A second browsing history: the site counter stores no site names, only keyed
  hashes, and drops those whenever the user clears history.
- Overriding a user who chose "Blank page" for new tabs in Settings.
- Patches to Firefox source where a supported hook exists (rebase cost).

## Approaches
1. **Own built-in page + Cybrsoft startup module** (chosen by the owner). The page
   ships in the `cybrsoft` chrome package. A startup module, registered
   through a chrome-manifest `category browser-before-ui-startup` entry (the
   same mechanism Firefox's own `BrowserComponents.manifest` uses, so no
   source patch), sets `AboutNewTab.newTabURL` and runs the site counter. The
   module is the base for the dashboard and workspaces later.
2. *Restyle Firefox's activity-stream new tab*: can't show our stats without
   patching a large prebuilt bundle on every rebase. Rejected.
3. *A real `about:` URL*: needs source patches. Possible later without changing
   the page.

## Decided
**Where things live** (all under `branding/cybrsoft/`, packaged by
`install-branding.sh` into chrome `cybrsoft`, like the first-run page):
- `newtab/newtab.html|css|js`: the page. `chrome://cybrsoft/content/newtab.html`.
  Strict CSP, no remote resources, no inline script. Same visual language as
  the first-run page: orange `#EE5A2F`, yellow `#F0CD72`, dark `#1B1210`,
  system font.
- `modules/CybrsoftStartup.sys.mjs`: `init()`, called at
  `browser-before-ui-startup`.
- `modules/SiteCounter.sys.mjs` + a pure, Node-testable core for the counting
  and day-rollover logic.
- `modules/Stats.sys.mjs`: `getSummary(range)` for the page.

**New tab and home.** In `init()`: if `browser.newtabpage.enabled` is true,
set `AboutNewTab.newTabURL` to the page. If false (user chose a blank page),
leave it. Branding prefs set `browser.startup.homepage` to the page.

**Stats** (`getSummary("week"|"all")` → `{ trackers, timeSavedMs, sites, since }`):
- Trackers: `TrackingDBService`. "week" = sum of `getEventsByDateRange`
  over the last 7 days including today; "all" = `sumAllEvents()`. All event
  types count (trackers, cookies, fingerprinters, cryptominers, social).
- Time saved: `trackers × 50 ms`, a stated assumption. Shown as "≈ 12 min" /
  "≈ 3 h 20 min", always with an "estimated" label and a tooltip saying
  "Assumes each blocked tracker would have taken about 50 ms to load".
- Sites: from the site counter (below).
- `since`: date of the earliest record, shown under "all time".

**Site counter** (revised 2026-11-28: the owner wants *different* sites, and
numbers that survive clearing history).
- Counts a site when a top-level page in a normal (non-private) window reports
  at least one blocked item in its content-blocking events. Site = base domain
  (eTLD+1). Private windows are not counted, matching Firefox's tracker
  database.
- Stores a **keyed hash** of each counted site: HMAC-SHA-256 with a random
  per-profile key kept in the same file. Each hash maps to the **last local day
  it was seen**. No site names are stored.
- **This week** = number of hashes last seen in the last 7 local days
  (including today) + frozen counts for those days (below). **All time** =
  number of hashes + frozen all-time count. A site visited 4 times in a week
  counts once.
- **Clearing history keeps the numbers.** On any history clearing (Clear
  history, "Forget about this site", clear-on-close; when in doubt treat it as
  a full clear), the hash list and key are deleted, but the numbers are kept
  as plain counts with no identities:
  - the all-time total goes into a frozen all-time count;
  - each dropped hash goes into a frozen count for its last-seen day, so it
    still ages out of "this week" on time;
  - a new key is generated.

  Cost, accepted by the owner: a site visited again after a clear is counted
  once more.
- Frozen per-day counts older than 7 days are discarded; hashes are kept
  until the next history clear.
- Storage: `cybrsoft-stats.json` in the profile, written atomically and
  debounced. A corrupt or unreadable file resets to zero and logs an error.
  It never breaks the page.
- "Day" means the local calendar day.

**Page behaviour.**
- The toggle state is the pref `cybrsoft.newtab.statsRange` (`week`|`all`,
  default `week`).
- Numbers load on open and refresh when the tab becomes visible again.
- Clicking the stats opens `about:protections` until our dashboard exists.
- A brand-new profile shows zeros with a line like "Start browsing — Cybrsoft
  counts what it blocks."
- If the stats can't be read, it shows "—" plus a small "Stats unavailable"
  note, never fake numbers. Outside the browser (`file://`) it shows a
  labelled preview with sample numbers marked "preview".

## Risks to verify in the first CI build
- `category` entries from a jar.mn manifest line and `chrome://` module URLs
  being accepted by `callModulesFromCategory` / `importESModule`. Fallback: a
  one-line patch adding the entry to `browser/components/BrowserComponents.manifest`
  plus a `resource://` mapping.
- The URL bar staying empty on the new tab (expected, since
  `BROWSER_NEW_TAB_URL` follows `AboutNewTab.newTabURL`).

## Left to the builder
- The exact layout and typography inside the brief above.
- The progress-listener mechanics for content-blocking events, and which
  sanitizer notification(s) signal a history clear.
- The debounce interval, and the pure-module file split and test framework,
  following `src/*/test.mjs`.
