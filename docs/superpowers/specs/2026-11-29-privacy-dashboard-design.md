# Cybrsoft privacy dashboard — design

## Intent
A **much richer version of the new-tab stats**, opened by clicking them. It's
a stats page, not a per-site control panel. It **replaces Firefox's own
protections page (`about:protections`) entirely**. Approved content and
approach: owner, 2026-11-29.

## Goals
- A page at **`about:protections`** (and the new-tab card) showing:
  1. **Headline:** the same three numbers as the new tab: trackers blocked,
     estimated time saved (labelled estimate, 50 ms per tracker), sites
     protected.
  2. **Range:** **Week | Month | All**, a segmented control, remembered.
  3. **Blocked per day:** a bar chart **stacked by kind**, with a hover/focus
     tooltip per bar showing each kind's count and the sites protected that
     day.
  4. **By kind:** trackers, tracking cookies, fingerprinters, social trackers,
     cryptominers. Each has its total and a one-line "what is this".
  5. **Highlights:** busiest day (date + count), daily average, "since" date.
  6. **What's protecting you:** live status of tracking protection
     (Strict/Standard/Custom), HTTPS-only, encrypted DNS, fingerprinting
     protection, uBlock Origin (installed + enabled), and cookie-banner
     rejection. Each shows ✓ or "Off", with a link to the place to change it.
  7. **How we count:** a short section saying what's real and what's
     estimated, and that uBlock Origin's own blocks aren't counted.
- Firefox's protections page is gone: every entry point lands on ours.

## Non-goals
Per-site controls or a toolbar panel. Which trackers were blocked on which
site over time (not recorded, by design). Firefox Monitor, VPN and Relay
promos. Exporting data.

## Anti-goals
- Any unlabeled estimate, or any fabricated or "sample" numbers inside the
  browser.
- A privileged page that web content can link to or frame.
- Bundled third-party JS (a charting library) in a privileged page.

## Approaches
1. **Extend the new-tab pages + modules** (chosen). New chrome page
   `dashboard.html`. `Stats` grows a `getDashboard(range)`. The chart is
   hand-drawn (HTML/CSS bars), with no library.
2. *Restyle Firefox's `about:protections`*: Firefox-branded, no time saved,
   sites or Month/All, and patched on every rebase. Rejected.
3. *Option 1 plus a chart library*: more third-party code in a privileged
   page for plain bars. Rejected.

## Decided
**Replacing `about:protections`.** Patch `browser/components/about/AboutRedirector.cpp`:
the `protections` entry points to `chrome://cybrsoft/content/dashboard.html`,
with the same flags as `about:preferences` (`ALLOW_SCRIPT |
IS_SECURE_CHROME_UI`). That loads it in the parent process with chrome
privileges and **drops `URI_SAFE_FOR_UNTRUSTED_CONTENT`**, so web pages can't
link to it. The new-tab card already navigates to `about:protections`.

**Data** (`Stats.getDashboard(range)` in `modules/Stats.sys.mjs`).
- Week = the last 7 local days including today. Month = the last 30. All =
  since the earliest record.
- Trackers by kind come from `TrackingDBService.getEventsByDateRange`
  rows (`type`, `count`, `timestamp`). Type ids map as follows:
  - `TRACKERS_ID` → tracker
  - `TRACKING_COOKIES_ID` → cookie
  - `FINGERPRINTERS_ID` and `SUSPICIOUS_FINGERPRINTERS_ID` → fingerprinter
  - `CRYPTOMINERS_ID` → cryptominer
  - `SOCIAL_ID` → social
  - unknown ids → tracker
- Chart buckets: one bar per day for Week and Month. For All, one bar per
  week; if that's more than 26 weeks, one bar per calendar month.
- **Sites per day:** `StatsCore` state gains `daily: {day: count}`. A site
  counts towards today the first time it's seen today (its last-seen day
  wasn't today yet). Kept 31 days. The sites series appears only on Week
  and Month bars, not on All buckets (per-week distinct isn't known). On a
  history clear, `daily` is kept, as it holds no identities.
- Headline totals are identical to the new tab for Week and All (same
  sources). Month sites = distinct hashes last seen in the last 30 days
  plus frozen counts for those days, so frozen per-day counts are kept 30
  days instead of 7.
- Highlights: the busiest day (by blocked total) in the range, the daily
  average (blocked total ÷ days in the range, rounded), and `since`.
- Protections status:
  - **Tracking protection**: `browser.contentblocking.category` (strict →
    ✓ "Strict"; standard → ✓ "Standard"; custom → "Custom").
  - **HTTPS-only**: `dom.security.https_only_mode`.
  - **Encrypted DNS**: `network.trr.mode` 2 or 3.
  - **Fingerprinting protection**: `privacy.fingerprintingProtection` or
    `privacy.resistFingerprinting`.
  - **uBlock Origin**: `AddonManager.getAddonByID("uBlock0@raymondhill.net")`
    present and `isActive`.
  - **Cookie banners**: `cookiebanners.service.mode` 1 or 2.
  - Links go to `about:preferences#privacy`, or `about:addons` for uBlock.
- A source that fails gives `null` and "—" on the page, never a guess.

**Page.** `branding/cybrsoft/dashboard/dashboard.html|css|js`, same CSP,
brand tokens and light/dark handling as the new tab.
- The range pref is `cybrsoft.dashboard.range` (`week`|`month`|`all`,
  default `week`), separate from the new tab's.
- Bars are keyboard-focusable and show the same tooltip on focus.
- Layout is one column at phone width.
- Outside the browser it shows labelled preview data.

**Version:** 0.6.0 (new feature), with a CHANGELOG entry.

## Risks for the first CI build
- The AboutRedirector patch applying (it's checked with `git apply --check`
  against the 153.7.0esr file before commit).
- Firefox code that assumes `about:protections` runs in a content process
  (its `AboutProtections` window actor only matches the privilegedabout
  process, so it shouldn't attach to our parent-process page).

## Left to the builder
- Exact visuals within the brief.
- The kind colours: brand orange first, then a validated palette per the
  dataviz guidance, readable in light and dark.
- The tooltip mechanics.
- Test file layout, following the new-tab tests.
