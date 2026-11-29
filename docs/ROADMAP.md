# Cybrsoft Browser — Implementation Roadmap

Phased plan aligned to the master spec (§19). Each phase ends with a working,
non-broken state and tested deliverables. Effort estimates are **order-of-
magnitude for a small team** and assume the engine decision in `ARCHITECTURE.md`.

> Rule: **nothing is marked "done" without executed tests** (spec §20). Status is
> tracked in `PROJECT_STATUS.md`, not here.

---

## Phase 1 — Research & architecture  *(this phase)*
**Goal:** prove the architecture before building UI.
- [x] Evaluate Gecko integration approaches → **soft-fork of Firefox** (ADR-0001)
- [x] Select technology stack (dictated by Gecko; §3)
- [x] Confirm WebExtension compatibility strategy (inherited; §5/§10)
- [x] Identify limitations, risks, blockers (§9, §11, §12)
- [x] Architecture document + ADRs + roadmap + status tracker
- [ ] **Stakeholder decisions:** B1–B6 (`ARCHITECTURE.md §11`)
**Exit:** architecture accepted; build infra + channel decided.

## Phase 2 — Browser foundation
**Goal:** a genuinely working, buildable Cybrsoft-named Firefox fork.
- [ ] Stand up fork tooling (fetch upstream → apply patches → build) — ADR-0002
- [ ] Reproducible **Windows build** of pinned upstream (green CI)
- [ ] Minimal branding swap (name/icons/about) + trademark removal
- [ ] Strip/lock telemetry & Mozilla services (§6.2) — first pass
- [ ] Verify core browsing, address bar, tabs, history, bookmarks, profile store
**Exit:** installable dev build that browses the web as "Cybrsoft Browser".
*Effort: weeks (dominated by build infra + toolchain).*

## Phase 3 — Cybrsoft interface
- [x] Cobal design system in chrome CSS (light + purpose-built dark) — `theme/`
- [~] Toolbar restyle + privacy control — `userChrome.css` (pending build-wiring)
- [x] New-tab + home page: Cybrsoft logo and real privacy stats (trackers blocked, estimated time saved, distinct sites protected; week/all time) — `branding/cybrsoft/newtab/` + `modules/` (first CI confirmation pending)
- [x] Settings UI (prototype) — `pages/settings/`
- [x] First-run setup (search-engine choice, privacy level, theme, tab layout) — `branding/cybrsoft/firstrun/`, shipped in the browser as `chrome://cybrsoft/content/welcome.html` (applies choices for real; first confirmation in a CI build pending)
**Exit:** the browser *looks and onboards* like a Cybrsoft product.
*Status: UI prototypes complete; wiring into `about:` pages needs the build (B1).*

## Phase 4 — Privacy foundation
- [x] Bundle & pin uBlock Origin 1.77.4 (SHA-256 verified, `config/extensions.lock`), installed per profile, updates via AMO — first CI confirmation pending
- [x] Cookie banners rejected by default (Firefox built-in, `cookiebanners.service.mode = 1`)
- [x] Privacy profiles Strict/Balanced/Custom → pref bundles (§6.3) — `prefs/profiles/`
- [x] ETP/TCP/FPP/DoH/HTTPS-only prefs defined — validated against build in P4/P7
- [ ] Cookie-popup reduction (via uBO lists) with site exceptions
- [ ] Permission management UI
**Exit:** Strict-by-default privacy that degrades gracefully with visible reasons.
*Status: pref/config bundles defined; wiring + per-site exceptions need the build (B1).*

## Phase 5 — Extensions & profiles
- [ ] Verify WebExtension install/remove/enable/permissions/update
- [ ] **Test with real extensions:** uBlock Origin, Bitwarden, Proton Pass,
      Dark Reader, SponsorBlock, Privacy Badger
- [ ] Extension management UI
- [ ] Multi-profile create/rename/delete + isolation verification
**Exit:** documented real-extension compatibility; isolated profiles.

## Phase 6 — Advanced features
- [x] **Privacy dashboard** (real data) — `about:protections` replaced by `branding/cybrsoft/dashboard/` (patch 0004): week/month/all stats, per-day chart by kind, highlights, live protection status. First CI confirmation pending. Per-site toolbar panel: not planned for now
- [ ] Workspaces — **deferred (2026-11-29)**: Firefox 153's built-in tab groups cover it for now. The tested state engine in `src/workspaces/` stays for later
- [ ] Vertical tabs (enable + restyle native)
- [ ] Verify inherited: Reader, pdf.js, PiP, translation (Bergamot), downloads
- [x] Import/export + encrypted local backup module — `tools/backup/` (11/11 tests)
**Exit:** defining features working on real data.
*Status: dashboard UI + backup module done; data-binding to the engine needs B1.*

## Phase 7 — Security & optimization
- [ ] Security review + dependency audit
- [ ] **Network audit:** packet-prove no browsing data / IDs leave device (§6.2)
- [ ] Performance + memory testing under realistic multi-tab load
- [~] Signed-update pipeline (MAR + feed) — built in 0.7.0 (`docs/UPDATES.md`): own signing keys, signed + double-verified MARs, GitHub-hosted feed. Pending: one-time key setup, then the first real update (0.7.0 → next) as the end-to-end proof
- [ ] Backup/recovery + website-compatibility testing
**Exit:** measured performance, verified-clean network, working signed updates.

## Phase 8 — Release preparation
- [ ] Windows installer (signed), app icon, version metadata
- [ ] Docs: README, build, CONTRIBUTING, SECURITY.md, THIRD_PARTY_NOTICES
- [ ] Release notes + final regression pass
- [ ] Verify **all** spec §23 criteria in `PROJECT_STATUS.md`
**Exit:** **1.0.0** — only when every release criterion is genuinely met.

---

## Cross-cutting, every phase
- Rebase onto latest upstream security release (the §9 treadmill) from Phase 2 on.
- Keep the patch set minimal; prefer prefs/CSS over C++.
- Update `PROJECT_STATUS.md` after each change; never leave the tree unusable.
