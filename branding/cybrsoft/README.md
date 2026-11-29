# Cybrsoft branding

This directory is fed to the Firefox build via
`--with-branding=browser/branding/cybrsoft` (see `build/mozconfig.windows`).

Firefox's branding mechanism expects a complete set of files (moz.build,
jar.mn, icons, installer strings, prefs). `build/scripts/install-branding.sh`
(run by `apply-patches.sh`) builds that set: it copies upstream's
`browser/branding/unofficial` — the set Mozilla ships for non-official builds —
to `browser/branding/cybrsoft` and overlays the files here on top. It fails the
build if any "Firefox"/"Mozilla"/"Nightly" product name survives in the brand
strings. Our `prefs/cybrsoft.js` privacy defaults are appended to the branding
prefs so they are active in the build.

The vendor name (profile folder, registry, application.ini) can't be set from
`configure.sh`; it comes from `patches/0001-app-vendor-cybrsoft.patch`.

## Required contents (to be produced in Phase 3)
| File | Purpose | Status |
|------|---------|--------|
| `configure.sh` | Sets `MOZ_APP_DISPLAYNAME="Cybrsoft Browser"`, vendor, ids | ✅ done |
| `pref/firefox-branding.js` | Branding-scoped prefs (update URL, homepage) | ✅ done |
| `locales/en-US/brand.ftl` | "Cybrsoft Browser" / "Cybrsoft" strings + trademark note | ✅ done |
| `branding.nsi` | Windows installer branding strings | ✅ generated (names, company, links rewritten by install-branding.sh) |
| `default16/32/48/64/128.png`, `firefox.ico`, `document.ico` | App + document icons | ✅ Cybrsoft B icon (`assets/`) |
| `content/about-logo*.png`, wordmark | About page / wordmark | TODO — needs brand assets |
| `VisualElements_*.png` + manifest | Windows tile assets | TODO |

> **Icons are intentionally not invented.** Per the spec, we do not fabricate an
> official logo. The chrome theme and a text/placeholder mark carry the identity
> until real Cybrsoft Browser icon assets are provided. A rendered identity
> preview (colors, type, mock chrome) is at `theme/cybrsoft/preview.html`.

## Trademark note
Mozilla's trademark policy **requires** removing Firefox/Mozilla branding in a
redistributed build. Every asset here must be Cybrsoft's own; none may reuse a
Mozilla mark. We also must not imply Mozilla endorsement. See
`docs/ARCHITECTURE.md §10`.

## Design source
Colors, type, gradient, and tone are defined in `docs/DESIGN_TOKENS.md`
(captured from the live Cobal identity). Icons are net-new Cybrsoft Browser
assets built in that system — we do **not** reproduce the Cobal product logo.

## Official logo (provided 2026-11-28)
`logo/cybrsoft-wordmark.svg` is a vector trace of the official Cybrsoft logo
("CY3RSOFT": thin geometric strokes; B drawn as a 3; R and F stems start at the
middle bar). Brand colours: orange `#EE5A2F`, yellow `#F0CD72`.
`logo/cybrsoft-wordmark-on-orange.svg` reproduces the original lock-up.
The browser's `content/firefox-wordmark.svg` / `about-wordmark.svg` use the same
letterforms, one-colour (`context-fill`) so they follow light/dark themes.

App icon (owner's choice, option B of `docs/icon-options.png`): the logo's
3-shaped B, yellow on an orange rounded square; private browsing uses purple.
`tools/branding/build-icons.py` generates every size from that one design:
`assets/` (default*.png, firefox.ico, firefox64.ico, pbmode.ico, document.ico,
Start tiles, About panel, installer bitmaps) and `theme-overrides/` (Mozilla
fox artwork elsewhere in the theme: sidebar logo, window icon, AI/sidebar
mascots, private-browsing logo). `install-branding.sh` copies both in and
fails if an upstream counterpart disappears.

## First-run setup (`firstrun/`)
`welcome.html`, `welcome.css` and `welcome.js` are the setup screen shown once
on a new profile. `install-branding.sh` packages them as
`chrome://cybrsoft/content/welcome.html`, in their own chrome package that web
pages can't load or frame, and generates `welcome-profiles.js` from
`prefs/profiles/{strict,balanced}.js`. The branding prefs point
`startup.homepage_welcome_url` at it.

It applies each choice through the browser's own services and shows any step
that failed:
- **Search engine.** Sets the default through the search service, for private
  windows too. Brave Search and Startpage are added by
  `distribution/policies.json`; DuckDuckGo stays the fallback default if setup
  is closed.
- **Privacy level.** See `docs/PRIVACY_PROFILES.md`.
- **Theme.** Enables the built-in system, light or dark theme.
- **Tabs.** Sets `sidebar.verticalTabs` and, for vertical, `sidebar.revamp`.

To open it again, type `chrome://cybrsoft/content/welcome.html` in the address
bar. Opened outside the browser it runs in preview mode and applies nothing.

## New tab (`newtab/`, `modules/`)
The new tab and home page: `chrome://cybrsoft/content/newtab.html`, packaged
by `install-branding.sh` together with the modules in `modules/`.

**How it gets there.** `modules/CybrsoftStartup.sys.mjs` is registered with a
chrome-manifest line, the same mechanism Firefox uses for its own startup
modules, so no source patch is needed:
`category browser-before-ui-startup chrome://cybrsoft/content/modules/CybrsoftStartup.sys.mjs CybrsoftStartup.init`

It sets `AboutNewTab.newTabURL` to the page, or to `about:blank` when the user
picks "Blank page" in Settings → Home. The home page is set by
`browser.startup.homepage` in `pref/firefox-branding.js`.

**The three numbers** (`modules/Stats.sys.mjs`). The range is "this week" (the
last 7 local days) or "all time", toggled on the page and saved in
`cybrsoft.newtab.statsRange`.
- **Trackers blocked by Cybrsoft**: Firefox's tracking-protection database (all
  blocked types). It doesn't include what uBlock Origin blocks, because uBlock
  doesn't share its counts.
- **Time saved**: an **estimate**, 50 ms per blocked tracker
  (`StatsCore.MS_PER_TRACKER`). Always labelled as estimated.
- **Sites protected**: different sites (base domain) where something was
  blocked on the page itself, counted by `modules/SiteCounter.sys.mjs`.
  - Private windows are not counted.
  - It stores keyed hashes only.
  - Clearing history drops them but keeps the totals (see
    `docs/PRIVACY_POLICY.md`).

If a source fails, the page shows "—", never a guess.

**Tests:**
- `node branding/cybrsoft/modules/test.mjs`: core logic.
- `node branding/cybrsoft/modules/test-privileged.mjs`: modules, with Firefox
  mocked.
- `node tools/branding/newtab-test.cjs`: the page, with Playwright.

## Privacy dashboard (`dashboard/`)
`chrome://cybrsoft/content/dashboard.html`, served as **`about:protections`**.
`patches/0004` points Firefox's protections page at it. It loads in the parent
process with chrome privileges (like `about:preferences`), and web pages can't
link to it. Because its document URL is `about:protections`, the page loads
its CSS and JS from absolute `chrome://` URLs, and its CSP allows `chrome:`.

What it shows comes from `Stats.getDashboard(range)` (`modules/Stats.sys.mjs`):
- the headline numbers;
- a per-day chart stacked by kind (per week or per month on All);
- totals by kind and highlights;
- live protection status, read from prefs and the add-on manager.

The range is stored in `cybrsoft.dashboard.range`. Kind colours were checked
with the dataviz palette validator. The chart has a legend, tooltips (hover or
keyboard focus) and a table view.

Test: `node tools/branding/dashboard-test.cjs`.

## Update-signing certificates (`update-certs/`)
`primary.der` and `secondary.der` are the public certificates the updater
trusts. `install-branding.sh` installs them over
`toolkit/mozapps/update/updater/release_{primary,secondary}.der`. The
`.pub.pem` copies are used to verify signatures in CI. These files are created
once by the `setup-update-signing` workflow; until then builds stop with a
message pointing to `docs/UPDATES.md`. The private keys are never in the repo.
