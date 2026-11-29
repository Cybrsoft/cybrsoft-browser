# Changelog

Cybrsoft Browser's own version numbers. Every build that changes anything gets a
new version (set in `config/cybrsoft.conf` → `CB_VERSION`), and its section
below becomes the release notes on GitHub. The Firefox ESR version it's based on
is listed in each release.

## 0.7.0 — 2026-11-29
- **In-browser updates.** Cybrsoft now checks for new versions once a day, downloads them in the background and offers "Restart to update". You can also check by hand in Settings → General → Updates.
- Updates are signed with Cybrsoft's own key. The browser rejects anything else, including Firefox's own updates.
- Windows asks once for permission when an update is applied, until Cybrsoft's programs are code-signed.
- **Install this version by hand once.** Later versions arrive inside the browser.

## 0.6.0 — 2026-11-29
- **New privacy dashboard** (`about:protections`, or click the stats on the new tab). It replaces Firefox's protections page and shows:
  - your three numbers for this week, this month or all time;
  - a chart of what was blocked each day, split by kind;
  - totals per kind (trackers, tracking cookies, fingerprinters, social trackers, cryptominers) with a short explanation of each;
  - highlights (busiest day, daily average);
  - **What's protecting you**: a live check of tracking protection, HTTPS-only, encrypted DNS, fingerprinting protection, uBlock Origin and cookie-banner rejection, with a link to change each;
  - how each number is counted.
- The chart has a table view and works with the keyboard.

## 0.5.1 — 2026-11-29
- Releases are now named by Cybrsoft's own version number (e.g. "Cybrsoft Browser 0.5.1") with these notes, instead of the Firefox version plus a build number. Older releases were renamed to match.
- No changes to the browser itself.

## 0.5.0 — 2026-11-29
- **uBlock Origin built in** (1.77.4, Mozilla-signed, checked at build time). You can disable or remove it.
- **New-tab and home page:** Cybrsoft logo plus your privacy stats: trackers blocked, estimated time saved and sites protected. This week, or all time with the toggle.
- **Cookie banners are rejected automatically** where Firefox has a rule for the site.
- **Fixed:** the browser's built-in settings (policies.json) were never actually included in the package. Now they are:
  - DuckDuckGo as the default until you choose
  - Brave Search and Startpage
  - Firefox AI off
  - no Mozilla accounts
  - no password manager
  - no Firefox Labs
- Originally published as test build 29.

## 0.4.0 — 2026-11-28
- **First-run setup:** choose your search engine (no default picked for you), privacy level, theme and tab layout.
- Brave Search and Startpage added as search engines.
- The Cybrsoft "B" icon replaces Firefox and Nightly icons everywhere.
- Password manager UI removed; Firefox Labs removed.
- Originally published as test build 27.

## 0.3.0 — 2026-11-28
- Official Cybrsoft wordmark; "Nightly" branding removed.
- Firefox AI, Mozilla accounts/sync and the password manager turned off.
- Built-in app updates disabled until Cybrsoft has its own signed update server.
- Originally published as test build 26.

## 0.2.0 — 2026-11-28
- One-file **setup .exe** installer (no UPX packing, to avoid antivirus false positives).
- Originally published as test build 25.

## 0.1.0 — 2026-11-28
- First working Cybrsoft Browser build (portable zip, not published as a release), from Firefox 153.7.0 ESR.
- Telemetry, studies and sponsored content off.
