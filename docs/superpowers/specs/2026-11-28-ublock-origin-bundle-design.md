# Bundle uBlock Origin — design (short)

**Intent.** Make Cybrsoft usable as a daily browser: ads and trackers blocked
out of the box, without the user hunting for an extension. First of four
"already planned" features (uBO → new-tab page → privacy dashboard →
workspaces), in that order, agreed 2026-11-28.

**Goals.** uBlock Origin is installed in every Cybrsoft profile (new and
existing) on first start. The bundled version is pinned and verified. It
updates normally. The user can disable or remove it.

**Non-goals.** Matching uBO's filter lists to the Strict/Balanced setup
choice. Per-site exceptions UI. Dashboard integration.

**Anti-goals.** An unverified or modified uBO. Forcing settings the user
can't change. A silent build that "succeeds" without uBO in it.

## Approaches
1. **Distribution add-on** (chosen, approved): put the AMO-signed XPI at
   `distribution/extensions/uBlock0@raymondhill.net.xpi` in the app.
   Firefox's `installDistributionAddons` installs it into the profile on
   start-up, once per profile, and respects later removal.
2. *Enterprise policy `ExtensionSettings` force-install*: the user can't
   remove it, and it downloads from AMO at runtime. Rejected.
3. *Built-in system add-on*: needs our own signing or source patches;
   breaks uBO's AMO updates. Rejected.

## Decided
- Source: uBO GitHub release asset `uBlock0_<ver>.firefox.signed.xpi`.
  That's the AMO-signed build (verified: signer "Mozilla AMO Production
  Signing Service", ID `uBlock0@raymondhill.net`, no `update_url`, so it
  updates via AMO). Pinned: **1.77.4**, SHA-256
  `5ffd52b863d5a02a639423e90252f7a7f8866c5599e360970f4d1f69dfc4b74a`.
- The build downloads it (with retries), verifies the SHA-256 and fails on
  mismatch. The XPI is not committed.
- Packaged with `distribution/policies.json` by `package.sh zip`, through
  the existing `@RESPATH@/distribution/*` manifest entry. CI checks the zip
  actually contains it.

## Changed from the approved sketch (builder's call, reported to the user)
- **Filter lists stay at uBO's defaults.** uBO's admin `toOverwrite.filterLists`
  is re-applied on *every* launch (`storage.js restoreAdminSettings`), which
  would lock the user's list choice. uBO's defaults already include
  EasyPrivacy, uBO Privacy, badware and URLhaus.
- **Cookie banners:** handled by Firefox's built-in banner handling instead
  (`cookiebanners.service.mode = 1`, also for private windows), which rejects
  banners where a rule exists. User-changeable in Settings.

## Left to the builder
Script layout, CI step placement, doc updates (THIRD_PARTY_NOTICES,
privacy policy table, extensions-bundled README).
