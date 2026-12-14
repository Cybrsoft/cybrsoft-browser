# Bundled extensions

Cybrsoft Browser ships a small set of WebExtensions preinstalled. We **bundle,
do not reimplement** — the content blocker is uBlock Origin, the best-in-class
tool, rather than a home-grown blocking engine (ARCHITECTURE §6.1).

## uBlock Origin
- **Role:** ad/tracker/cosmetic/cookie-popup blocking; its logger feeds the
  real-data privacy dashboard (ARCHITECTURE §6.4).
- **License:** GPL-3.0-or-later. Bundled **unmodified** as a separate `.xpi`,
  not statically linked — keeps license boundaries clean (see
  `THIRD_PARTY_NOTICES.md`).
- **Pinning & verification:** pinned in `config/extensions.lock`. The XPI is
  **not committed**; `build/scripts/fetch-extensions.sh` downloads it at
  package time and the build **fails** if its SHA-256 differs.

  | Field | Value |
  |-------|-------|
  | Version | 1.77.4 |
  | Source | uBlock Origin's GitHub release asset `uBlock0_1.77.4.firefox.signed.xpi`: the AMO-signed build (signer "Mozilla AMO Production Signing Service") |
  | SHA-256 | `5ffd52b863d5a02a639423e90252f7a7f8866c5599e360970f4d1f69dfc4b74a` |

- **How it's installed:** `package.sh zip` puts it at
  `distribution/extensions/uBlock0@raymondhill.net.xpi` in the app. Firefox
  installs it into each profile on start-up (new and existing profiles), once:
  if the user removes it, it stays removed. It has no custom update URL, so it
  updates through addons.mozilla.org like any AMO install.
- **Android:** the same file is put in the APK's assets
  (`android/scripts/build.sh`) and installed once on first start, also
  allowed in private tabs (`CybrsoftBundledAddons.kt`). Removal is respected
  the same way.
- **Filter lists:** uBlock Origin's own defaults (already include EasyPrivacy,
  uBlock Privacy, badware and malware lists). We don't preset lists through
  uBO's admin settings: its `toOverwrite.filterLists` is re-applied on every
  launch, which would undo the user's own list choices. Matching lists to the
  Strict/Balanced choice is not done yet. Cookie banners are handled by
  Firefox's built-in banner rejection instead (`prefs/cybrsoft.js`).
- **Filter-list updates:** fetched on uBO's normal schedule from the lists'
  own endpoints. No Cybrsoft identifier is attached; updates carry no user
  tracking (ARCHITECTURE §6).

## Not bundled (by design)
- **Password managers** — none bundled; users bring Bitwarden / Proton Pass via
  the extension system (spec §11). We never create a Cybrsoft password store.

## Status
Bundled in the build since 2026-11-28 (`config/extensions.lock`,
`build/scripts/fetch-extensions.sh`, `package.sh zip`). CI checks the package
contains it. First confirmation in a CI build is pending.
