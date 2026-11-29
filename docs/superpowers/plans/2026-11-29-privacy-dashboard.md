# Privacy Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `about:protections` shows Cybrsoft's own dashboard: headline stats, Week/Month/All, a per-day chart stacked by kind, totals by kind, highlights, live protection status, and "how we count".

**Architecture:**
- Pure functions in `StatsCore` turn tracker-DB events and counter state into series, totals and highlights.
- `Stats.getDashboard(range)` reads Firefox (tracking DB, prefs, AddonManager) and feeds the core.
- A chrome page `dashboard.html` renders it with hand-drawn bars.
- Patch 0004 points `about:protections` at the page.

**Tech Stack:** Firefox 153 system ESM, plain HTML/CSS/JS, Node tests (mocked globals), Playwright page test, a C++ one-line patch.

**Spec:** `docs/superpowers/specs/2026-11-29-privacy-dashboard-design.md`

## Global Constraints
- Kinds and their order: `tracker`, `cookie`, `fingerprinter`, `social`, `cryptominer`. Labels: "Trackers", "Tracking cookies", "Fingerprinters", "Social trackers", "Cryptominers".
- Ranges: `week` = the last 7 local days, `month` = the last 30, `all` = since the earliest record. Pref `cybrsoft.dashboard.range`, default `week`.
- All buckets: weekly (7-day blocks ending today) when the range is ≤ 182 days, else calendar months.
- Sites series: daily counts only (Week/Month). `null` on All buckets.
- Time saved = 50 ms per blocked item, always labelled as an estimate.
- No fabricated numbers in the browser: a failed source gives `null` → "—".
- The page is not web-linkable (patch drops `URI_SAFE_FOR_UNTRUSTED_CONTENT`). Same CSP as the new tab. No third-party JS.
- Version **0.6.0**, with a CHANGELOG section.

## Review Focus
- **A brand-new profile (no events, `since` null).** It must render zeros and an empty chart, without errors. Pinned by T1 `empty series` and T3 `zeros render`.
- **All range spanning more than 182 days.** It must switch to months with correct sums. Pinned by T1 `all > 182 days buckets by month`.
- **Unknown tracker-DB type ids.** They count as tracker, not dropped. Pinned by T2 `unknown type counts as tracker`.
- **uBlock Origin removed or disabled.** It shows "Off" plus a link, without throwing. Pinned by T2 `protections: ubo disabled`.
- **Day rollover with existing `daily` data and history clears.** `daily` is kept through freeze and pruned after 31 days. Pinned by T1 `daily survives freeze`.

---

### Task 1: Core: daily sites, month range, series, highlights
**Files:** Modify `branding/cybrsoft/modules/StatsCore.sys.mjs`, `branding/cybrsoft/modules/test.mjs`

**Interfaces (produces):**
- `KINDS: string[]`
- State gains `daily: {[day]: number}` (normalize: valid days only, non-negative ints).
- `recordSite` increments `daily[today]` when the hash wasn't already seen today.
- `prune` keeps `daily` 31 days and `frozenDays` 30 days.
- `counts(state, today, days = 7) -> {week, all}`. `week` becomes "in the last `days` days"; existing callers are unchanged.
- `rangeDays(range, today, since) -> string[]`: week 7, month 30, all = since..today (or `[today]` if `since` is null).
- `buildSeries(events: {day, kind, count}[], range, today, since, daily) -> { buckets: [{key, from, to, byKind, total, sites}], byKind, total }`.
- `highlights(events, days: string[]) -> { busiestDay: {day, count} | null, dailyAverage: number }`. The average is rounded.

- [ ] **Step 1: Tests (failing):**
  - `daily counts first visit per day`: hash A twice today plus B today gives `daily[today] === 2`; A again tomorrow gives `daily[tomorrow] === 1`.
  - `daily survives freeze`.
  - `prune keeps daily 31 / frozenDays 30`.
  - `counts month`: a site last seen 20 days ago counts in `counts(s, today, 30).week` but not in `counts(s, today, 7)`.
  - `rangeDays week/month/all`.
  - `buildSeries week`: 7 buckets, events summed per kind, `sites` from `daily`, totals equal the sum of the buckets.
  - `buildSeries all ≤182 days buckets by week`: the last bucket ends today.
  - `all > 182 days buckets by month`: keys `"YYYY-MM"`, sums correct, `sites` null.
  - `empty series`: since null, no events, gives one bucket of zeros.
  - `highlights`: busiest day plus average over the range days. With no events it's `null` and 0.
- [ ] **Step 2:** Run `node branding/cybrsoft/modules/test.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `bash tools/run-tests.sh`. Expected: ALL TESTS PASSED, with the privileged tests still green.
- [ ] **Step 5:** Commit: "Dashboard: core series, month range, daily sites".

### Task 2: `Stats.getDashboard` + protections status
**Files:** Modify `branding/cybrsoft/modules/Stats.sys.mjs`, `branding/cybrsoft/modules/test-privileged.mjs`

**Interfaces (produces):**
- `Stats.getDashboard(range) -> { range, headline: {trackers, timeSavedMs, timeSavedText, sites}, series: buildSeries(...) | null, highlights | null, since, protections: [{id, label, on: boolean|null, detail, link}] }`. Any part can be `null` when its source failed.
- Protection ids, in this order: `tracking`, `https`, `dns`, `fingerprinting`, `ublock`, `cookiebanners`.
- `SiteCounter.counts(days = 7)` passes `days` through. `SiteCounter.daily()` returns a copy of `daily`.
- Type mapping uses the `Ci.nsITrackingDBService` constants. Rows' `timestamp` is `"YYYY-MM-DD"`.

- [ ] **Step 1: Tests (failing):**
  - `dashboard week sums by kind`: mock rows of `{type, count, timestamp}` via `getResultByName`.
  - `unknown type counts as tracker`.
  - `month uses 30-day sites`.
  - `tracker db failure → headline.trackers null, series null, protections still listed`.
  - `protections: all on`, with prefs set accordingly.
  - `protections: ubo disabled` (`isActive` false) and `ubo missing` (null addon): `on: false`, link `about:addons`.
  - `tracking custom → on null with detail "Custom"`.
- [ ] **Step 2:** Run `node branding/cybrsoft/modules/test-privileged.mjs`. Expected: FAIL.
- [ ] **Step 3:** Implement. Add `AddonManager: "resource://gre/modules/AddonManager.sys.mjs"` to the lazy getters.
- [ ] **Step 4:** Run `bash tools/run-tests.sh`. Expected: ALL TESTS PASSED.
- [ ] **Step 5:** Commit: "Dashboard: Stats.getDashboard and protection status".

### Task 3: Dashboard page
**Files:**
- Create `branding/cybrsoft/dashboard/dashboard.html|css|js` and `tools/branding/dashboard-test.cjs`
- Modify the new-tab card title ("Open privacy dashboard")

Load the `dataviz` skill before writing chart code. Bars are stacked by kind using brand orange plus a palette validated for light and dark. Each bar is focusable (`tabindex=0`) with an `aria-label` listing its numbers. The tooltip shows on hover and focus.

- [ ] **Step 1: Playwright test (failing), using mocked `Stats.getDashboard`:**
  - week by default;
  - the range control (`role=radiogroup`) switches to month and all, and saves the pref;
  - headline numbers are formatted, and time is labelled estimated;
  - chart bar count = buckets, and the tooltip on focus shows per-kind numbers;
  - by-kind list in the fixed order;
  - highlights;
  - protections show ✓ / Off / Custom, and an Off item has a link;
  - `zeros render`;
  - a `null` series shows "Chart unavailable";
  - preview outside the browser;
  - no page errors, and no overflow at 400 px;
  - screenshots in light, dark and narrow.
- [ ] **Step 2:** Run `node tools/branding/dashboard-test.cjs <scratch>`. Expected: FAIL.
- [ ] **Step 3:** Implement the page.
- [ ] **Step 4:** Run the test and look at the screenshots.
- [ ] **Step 5:** Commit: "Dashboard: Cybrsoft privacy dashboard page".

### Task 4: Replace about:protections, package, version
**Files:**
- Create `patches/0004-about-protections-cybrsoft-dashboard.patch`
- Modify `patches/series`, `build/scripts/install-branding.sh` (copy `dashboard/*`, require `dashboard.html`), `config/cybrsoft.conf` (`CB_VERSION="0.6.0"`), `CHANGELOG.md`, `branding/cybrsoft/README.md`, `docs/ROADMAP.md`, `docs/PROJECT_STATUS.md`, `pages/README.md` (remove `pages/dashboard/`)

- [ ] **Step 1:** Make the patch against `FIREFOX_153_7_0esr_RELEASE` `browser/components/about/AboutRedirector.cpp`. Change the `protections` entry to `"chrome://cybrsoft/content/dashboard.html"` with flags `ALLOW_SCRIPT | IS_SECURE_CHROME_UI`. Run `git apply --check`. Expected: clean.
- [ ] **Step 2:** Update packaging. Then run `install-branding.sh` on the fake engine. Expected: jar.mn lists `content/cybrsoft/dashboard.*`.
- [ ] **Step 3:** Version 0.6.0 plus the CHANGELOG entry. Update the docs and delete `pages/dashboard/`.
- [ ] **Step 4:** Run `bash tools/run-tests.sh` (ALL TESTS PASSED) and `bash build/scripts/selftest.sh`.
- [ ] **Step 5:** Commit: "Dashboard replaces about:protections; 0.6.0". Push.
