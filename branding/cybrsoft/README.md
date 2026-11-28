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
| `default16/32/48/64/128.png`, `firefox.ico`, `document.ico` | App + document icons (Cobal identity) | ⚠️ upstream *unofficial* placeholders — **needs real brand assets before any public release** |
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

App icon: still upstream's placeholder globe. Candidates derived from the logo
are in `docs/icon-options.png`, waiting for the owner's choice.
