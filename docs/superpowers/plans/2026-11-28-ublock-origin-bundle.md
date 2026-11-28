# Bundle uBlock Origin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Cybrsoft build ships a pinned, hash-verified, AMO-signed uBlock Origin that Firefox installs into each profile on start-up. Firefox's own cookie-banner rejection is on by default.

**Architecture:** A pin file lists the extension (ID, version, URL, SHA-256). `fetch-extensions.sh` downloads it into `.cache/extensions/` and verifies it. `package.sh zip` copies verified XPIs into `dist/bin/distribution/extensions/<id>.xpi` before `mach package`, and fails if any is missing. CI then checks the zip really contains it.

**Tech Stack:** bash (MozillaBuild / Linux), curl, sha256sum, PowerShell (CI verify step).

**Spec:** `docs/superpowers/specs/2026-11-28-ublock-origin-bundle-design.md`

## Global Constraints
- Pin: `uBlock0@raymondhill.net`, version `1.77.4`, URL `https://github.com/gorhill/uBlock/releases/download/1.77.4/uBlock0_1.77.4.firefox.signed.xpi`, SHA-256 `5ffd52b863d5a02a639423e90252f7a7f8866c5599e360970f4d1f69dfc4b74a`.
- The XPI is never committed (`.cache/` is git-ignored); it's never modified.
- A hash mismatch or a failed download fails the build. There's no "continue without uBO".
- Scripts follow the existing style: `. common.sh`, `log`/`ok`/`die`, `set -euo pipefail`.

## Review Focus
- A cached XPI whose hash no longer matches the pin (corrupt or stale cache) must be re-downloaded, not trusted. Pinned by the selftest "stale cache is replaced".
- The download succeeding with an HTML error page (HTTP 200 from a proxy) must fail on hash, not get packaged. Covered by the hash check; the selftest "wrong hash fails" pins it.
- A pin file with comments or blank lines must parse. Pinned by the selftest's pin-file fixture, which includes both.
- `package.sh zip` run on a host where the fetch never ran must fetch first, not package without uBO. Pinned by `package.sh` calling the fetch itself.
- The zip produced without `distribution/extensions/…xpi` (packaging silently dropped a subdir) must fail CI. Pinned by the CI verify step.

---

### Task 1: Pinned fetch-and-verify script, with selftests

**Files:**
- Create: `config/extensions.lock`
- Create: `build/scripts/fetch-extensions.sh`
- Modify: `build/scripts/selftest.sh` (new section 4, before the summary)

**Interfaces:**
- Produces: `config/extensions.lock`, whitespace-separated lines `<id> <version> <url> <sha256>`, `#` comments and blank lines allowed.
- Produces: `build/scripts/fetch-extensions.sh [lockfile] [outdir]`. Defaults: `${CB_ROOT}/config/extensions.lock` and `${CB_ROOT}/.cache/extensions`. Writes `<outdir>/<id>.xpi`. Exit 0 only if every entry is present and verified.

- [ ] **Step 1: Selftest section 4 (failing).** Use a temp dir under `.cache/selftest-ext`, a local fixture file served by a `file://` URL, and a fixture lock with a comment line and a blank line. Checks:
  - "good hash fetches": the script exits 0 and `<out>/test@x.xpi` exists.
  - "wrong hash fails": a lock with a wrong sha256 makes the script exit non-zero and leaves no `<id>.xpi`.
  - "stale cache is replaced": put garbage at `<out>/test@x.xpi`, then run with the good lock; it exits 0 and the file hash equals the pin.
  - "real lock parses": `config/extensions.lock` has exactly one entry, `uBlock0@raymondhill.net`.
- [ ] **Step 2:** Run `bash build/scripts/selftest.sh`. Expected: section 4 checks FAIL (script missing).
- [ ] **Step 3:** Write `config/extensions.lock` with the Global Constraints pin and a header comment saying how to bump it: change the version and URL, then put the new hash from the downloaded file. Write `fetch-extensions.sh`. For each entry:
  - If the cached file's hash matches, keep it.
  - Otherwise download to `<id>.xpi.part` with `curl -fL --retry 4 --retry-delay 5`, verify, then `mv` to `<id>.xpi`.
  - On mismatch, delete the `.part` and `die` with expected vs actual.
- [ ] **Step 4:** Run the selftest. Expected: all pass. Then run the real fetch once: `bash build/scripts/fetch-extensions.sh`. Expected: `ok` and the 6.4 MB `.cache/extensions/uBlock0@raymondhill.net.xpi`.
- [ ] **Step 5:** Commit: "Pin and verify bundled extensions (uBlock Origin 1.77.4)".

### Task 2: Package into the browser and verify in CI

**Files:**
- Modify: `build/scripts/package.sh` (`do_zip`)
- Modify: `.github/workflows/build-windows.yml` (step "Verify the browser package")

**Interfaces:**
- Consumes: `fetch-extensions.sh` and the `<outdir>/<id>.xpi` layout from Task 1.

- [ ] **Step 1:** In `do_zip`, after installing `policies.json`:
  - Run `"${CB_ROOT}/build/scripts/fetch-extensions.sh"`.
  - Recreate `${d0}/dist/bin/distribution/extensions/` empty, so removed pins don't linger.
  - Copy each `.cache/extensions/*.xpi` into it.
  - `die` if the directory ends up empty.
- [ ] **Step 2:** In the CI verify step, after `$pkg` is found, open the zip with `System.IO.Compression.ZipFile` and require entries ending in `distribution/policies.json` and `distribution/extensions/uBlock0@raymondhill.net.xpi`. `throw` naming the missing one otherwise, and print `BUNDLED OK: …` on success.
- [ ] **Step 3:** Verify locally:
  - `bash -n build/scripts/package.sh` is clean.
  - The workflow YAML parses: `python3 -c "import yaml,sys;yaml.safe_load(open(sys.argv[1]))" .github/workflows/build-windows.yml`.
  - The real check happens in the next CI run; say so in the status docs.
- [ ] **Step 4:** Commit: "Package uBlock Origin into the browser; CI fails if it's missing".

### Task 3: Cookie-banner pref and docs

**Files:**
- Modify: `prefs/cybrsoft.js`
- Modify: `extensions-bundled/README.md`, `THIRD_PARTY_NOTICES.md`, `docs/PRIVACY_POLICY.md`, `docs/PROJECT_STATUS.md`, `docs/ROADMAP.md`

- [ ] **Step 1:** Append to `prefs/cybrsoft.js`, with a comment saying "rule-based; user can change it in Settings → Privacy":
  - `pref("cookiebanners.service.mode", 1);`
  - `pref("cookiebanners.service.mode.privateBrowsing", 1);`
- [ ] **Step 2:** Update the docs:
  - `extensions-bundled/README.md`: fill in the pin table (version, source = uBO GitHub release of the AMO-signed XPI, SHA-256). Packaging = `distribution/extensions`, installed per profile and removable. Filter lists = uBO defaults, and why (`toOverwrite` re-applies every launch). Status.
  - `THIRD_PARTY_NOTICES.md`: uBO 1.77.4, GPL-3.0, unmodified.
  - Privacy policy table: a row for uBO filter-list updates (list hosts) and uBO updates (AMO), plus Firefox cookie-banner rules (Mozilla Remote Settings).
  - ROADMAP Phase 4: the uBO line becomes `[x]` "bundled; first CI confirmation pending".
  - PROJECT_STATUS: the same.
- [ ] **Step 3:** Verify: `bash build/scripts/selftest.sh` passes. `install-branding.sh` against the scratch fake engine still passes, since the pref file has no `#` lines.
- [ ] **Step 4:** Commit: "Reject cookie banners by default; document bundled uBlock Origin", then push.
