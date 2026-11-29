# Changelog

Cybrsoft Browser's own version numbers. Every build that changes anything gets a
new version (set in `config/cybrsoft.conf` → `CB_VERSION`), and its section
below becomes the release notes on GitHub. The Firefox ESR version it's based on
is listed in each release.

## 0.4.0 — 2026-11-29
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
- Release names now use Cybrsoft's own version number.
- First published as test build 29 (`v153.7.0-build29`).

## 0.3.0 — 2026-11-28
- **First-run setup:** choose your search engine (no default picked for you), privacy level, theme and tab layout.
- Brave Search and Startpage added as search engines.
- The Cybrsoft "B" icon replaces Firefox and Nightly icons everywhere.
- Password manager UI removed; Firefox Labs removed.
- Published as test build 27.

## 0.2.0 — 2026-11-28
- One-file **setup .exe** installer (no UPX packing, to avoid antivirus false positives).
- Official Cybrsoft wordmark; "Nightly" branding removed.
- Firefox AI, Mozilla accounts/sync and the password manager turned off.
- Published as test builds 25–26.

## 0.1.0 — 2026-11-28
- First working Cybrsoft Browser build (portable zip), from Firefox 153.7.0 ESR.
- Telemetry, studies and sponsored content off.
