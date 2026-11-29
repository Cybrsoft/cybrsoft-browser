# Cybrsoft Browser — Project Status (living record)

**Updated:** 2026-11-18 · **Phase:** 2 (Browser foundation — in progress) · **Version:** pre-0.1

This is the single source of truth for what is actually done vs. claimed, per
spec §21. **No feature is listed as complete without executed tests.**

---

## Completed
**Phase 1**
- Architecture research (Gecko paths, fork landscape, build reqs, tooling)
- Engine decision: **Firefox soft-fork** — ADR-0001
- Build-tooling direction: in-house Gluon/Surfer-style toolchain — ADR-0002
- Architecture document, roadmap, design tokens, this tracker
- Public GitHub repo live; baseline pushed

**Phase 2 (so far)**
- Fork-tooling backbone: `config/cybrsoft.conf` pin (Firefox **153esr**),
  `fetch-source.sh`, `apply-patches.sh`, `build.sh`, `package.sh`
- **Rebase automation** (`rebase.sh`): tests the patch queue against a new ESR
  release and reports clean/conflict — the core of the solo security treadmill
- Telemetry/services **kill-list** via `prefs/cybrsoft.js` + locked
  `autoconfig/cybrsoft.cfg` (no source patches needed)
- `build/mozconfig.windows`, patch-queue structure, branding skeleton
- Windows CI workflow scaffold (`.github/workflows/build-windows.yml`)
- Build/rebase/tooling docs (`BUILD.md`, `REBASE.md`, `FORK_TOOLING.md`)
- **Self-test passing 5/5** (`selftest.sh`): config/series parsing + patch
  conflict detection verified on Linux
- **ESR watch automation**: `check-upstream.sh` (version-compare verified on 5
  fixtures) + weekly `esr-watch.yml` that opens a GitHub issue on a new ESR
- **Branding + first theme pass**: `theme/cybrsoft/tokens.css` (light + navy
  dark), `userChrome.css` chrome theme, Firefox branding files (`configure.sh`,
  `brand.ftl`, branding prefs), and a rendered `theme/cybrsoft/preview.html`

**Governance / licensing (spec §18)**
- `LICENSE` (exact MPL-2.0), `CONTRIBUTING.md`, `SECURITY.md`,
  `THIRD_PARTY_NOTICES.md`

**Phase 4 (config-level)**
- Privacy profiles: `prefs/profiles/{strict,balanced,custom}.js` +
  `docs/PRIVACY_PROFILES.md` (chosen in first-run setup; Balanced pre-selected)
- uBlock Origin 1.77.4 bundled: pinned + SHA-256 verified at build time
  (`config/extensions.lock`, `build/scripts/fetch-extensions.sh`), packaged in
  `distribution/extensions`, CI fails if missing. First CI confirmation pending.

**First-run setup (built into the browser)**
- `branding/cybrsoft/firstrun/`: opens once on a new profile and applies the
  chosen search engine, privacy level, theme and tab layout through the
  browser's own services. Tested with mocked services; first check in a real
  CI build pending.

**New-tab page (built into the browser)**
- `branding/cybrsoft/newtab/` + `branding/cybrsoft/modules/`: new tab and home
  page with trackers blocked (Firefox's tracking DB), estimated time saved
  (50 ms per tracker, labelled) and distinct sites protected (our own counter,
  keyed hashes only, kept through history clears as plain counts). 62 module
  tests + a Playwright page test.
- Unverified until the first CI build: Firefox accepting our startup hook
  (`category browser-before-ui-startup` from the branding jar manifest, with a
  `chrome://` module URL). Fallback: a one-line patch adding the entry to
  `browser/components/BrowserComponents.manifest`.

**Privacy dashboard (built into the browser)**
- `branding/cybrsoft/dashboard/` served as `about:protections` (patch 0004,
  replacing Firefox's page): week/month/all stats, per-day chart by kind,
  highlights, live protection status, how we count. Module + page tests pass.
  First CI confirmation pending.

**Phase 3 UI (working prototypes, not yet engine-wired)**
- `pages/settings/`,
  `pages/search-engines.json` (no imposed default)
- `pages/errors/` Cybrsoft error pages (DNS, offline, timeout, cert, malicious,
  protection block)
- `config/keyboard-shortcuts.json` + `docs/KEYBOARD_SHORTCUTS.md` (customizable)

**Phase 6 — advanced features**
- **Backup/export**: `tools/backup/` isomorphic Web Crypto impl + `docs/BACKUP_FORMAT.md`
  — **11/11 tests passing** (encryption, wrong-password, tamper detection)

**Phase 7 — CI**
- `.github/workflows/ci.yml` verifies the repo on every push via
  `tools/run-tests.sh` (selftest, module tests, upstream check, validation) — no build needed
- `tools/validate.py` asset validator

**Feature logic modules (`src/`) — tested, engine-independent (~194 unit tests)**
- `workspaces/` (20), `privacy/` aggregation — real data, never fabricates (16),
  `search/` omnibox (23), `shortcuts/` validation (11)
- `bookmarks/` tree (17), `history/` + frecency (14), `downloads/` state machine (20)
- `permissions/` per-site (15), `exceptions/` scoped privacy exceptions (13)
- `theme/` resolution (12), `profiles/` multi-profile + isolation (13)
- `omnibox/` unified address-bar suggestions (11), `import/` Netscape bookmark import (11)
- `session/` tab restoration + session snapshot/restore (14)
- `integration/` full-profile encrypted backup round-trip across all modules (9)
- **~230 unit tests across 16 modules.** `npm test` / `bash tools/run-tests.sh`
  runs everything; CI runs it per push

## Decisions locked (2026-11-18)
- **Upstream channel:** Firefox **ESR** (B3)
- **Rebase ownership:** **Solo** → rebase automation is a first-class goal (B6)
- **Brand capture:** ✅ **done** — `cobal.framer.ai` allowlisted and the real identity (palette incl. dark navy family, Inter + Bricolage Grotesque, signature gradient, tone) captured into `DESIGN_TOKENS.md` (B5)
- **Code hosting:** public **GitHub** under a Cybrsoft org (B7) — *pending owner creating the repo*

## In progress
- Phase 2: chrome theme (`userChrome.css`) written but **not yet validated
  against a running build** (blocker B1); icon assets still needed from brand
- Build infrastructure (B1) deferred — **maintainer PC lacks 40 GB; builds run
  in cloud CI, not locally.** Options in `BUILD_INFRA.md`; not needed for Phase 2
  source work
- Release-time blockers open: code-signing cert (B2). Update server (B4): built in 0.7.0 (signed MARs + GitHub-hosted feed, `docs/UPDATES.md`); needs the one-time key setup and a first real update to confirm

## Not started
- First actual **compiled binary** — needs build infra (B1); tooling is ready
  to drive it
- Source patches for branding strings / chrome CSS (added against the real
  engine tree once `fetch-source.sh` has run)
- Phases 3–8

## Known limitations / honest caveats
- **No build exists yet.** Nothing here is a working browser; this is the
  pre-implementation architecture gate.
- **Cobal brand not captured:** `cobal.framer.ai` was not reachable from the
  build environment (host not allowlisted). Design tokens in
  `DESIGN_TOKENS.md` are the agreed starting point only.
- **Permanent security-rebase treadmill** (~4 weeks/upstream release) is a
  structural commitment, not a one-time task (ARCHITECTURE §9).
- Some privacy-dashboard data points may be "not available" rather than
  fabricated (ARCHITECTURE §6.4).

## Blockers (owner input needed)
See `ARCHITECTURE.md §11`: B1 build infra · B2 code-signing cert · B3 ESR vs
stable · B4 update server · B5 brand capture · B6 team/cadence commitment.

## Test results
- `build/scripts/selftest.sh` → **5/5 passed** (Linux).
- `build/scripts/check-upstream.sh` version-compare → **5/5 fixtures passed**.
- `bash -n` syntax check: **all 8 scripts pass.**
- `bash tools/run-tests.sh` → **ALL PASSED** (2026-11-19): backup 11, workspaces
  20, privacy 16, search 23, shortcuts 11, fork-tooling selftest 5, asset
  validation OK.
- CI (`.github/workflows/ci.yml`) runs the full suite on every push.
- **NOT yet executed** (need Windows + ~40 GB, blocker B1): `fetch-source.sh`
  against the real 153esr tarball, `build.sh`, `package.sh`, and wiring the UI
  pages / theme / prefs into a running build. No compiled binary exists yet —
  stated plainly, not claimed as working.

## Next steps
1. **Stand up build infra (B1)** → run `fetch-source.sh` + first `mach build`.
   This is now the main gate: tooling, prefs, theme, pages, and profiles are all
   ready to be wired into a real build.
2. Wire UI pages → `about:` pages; apply theme + profiles as source patches.
3. Phase 5: test real extensions (uBlock Origin is bundled).
4. Provide real Cybrsoft Browser icon assets (branding), set security contact
   (B2 cert, B4 update server) ahead of any release.
