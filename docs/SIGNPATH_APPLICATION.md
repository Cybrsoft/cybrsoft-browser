# SignPath Foundation application — prep sheet

Source of the rules: <https://signpath.org/terms> (read 2026-11-28).
Apply at <https://signpath.org/apply> (an embedded form; fields may differ from
the drafts below, so adapt them).

## Checklist before submitting
| Requirement (signpath.org/terms) | Status |
|---|---|
| OSI license, no commercial dual-licensing | ✅ MPL-2.0 |
| No proprietary components | ✅ Firefox source + our MPL code. uBlock Origin (GPLv3) will be bundled unmodified |
| Actively maintained | ✅ commits in Nov 2026 |
| **Already released** in the form to be signed | ⏳ publish the first GitHub pre-release (build-windows with "publish_release") |
| Functionality described on the download page | ⏳ release notes + README describe it; make sure the release page says what the browser is |
| **MFA** on GitHub **and** SignPath for every team member | ⏳ enable GitHub 2FA (Settings → Password and authentication) |
| **"Code signing policy"** on the home page, with the required sentence, team roles, privacy statement | ✅ drafted in `README.md` ("Code signing policy") |
| Privacy policy linked (the browser makes background connections) | ✅ `docs/PRIVACY_POLICY.md` (connection table still to be verified by traffic capture) |
| Uninstaller provided | ✅ NSIS installer registers an uninstaller |
| Every release manually approved before signing | ✅ BenDaDev approves in SignPath |
| Signed binaries: product name / version metadata consistent | ✅ `cybrsoft.exe` and the installer carry "Cybrsoft Browser" / 153.7.0 |

## ⚠️ Two things to raise in the application
1. **Upstream code.** The terms allow signing a modified upstream project if
   (a) upstream publishes signed builds (Mozilla signs Firefox ✅), (b) the
   project *"visibly uses a fork of the upstream project, e.g. using GitHub's
   fork feature"*, and (c) release branches are based on upstream branches that
   are usually signed. We currently build from Mozilla's official signed
   **source tarball** (SHA256-verified) plus a public **patch queue**
   (`patches/`), not a GitHub fork. Ask whether that's acceptable, or whether
   they want a fork of `mozilla-firefox/firefox` (e.g. `Cybrsoft/firefox`)
   with an `esr153`-based release branch. We can switch if required.
2. **Build platform.** Signing requests must come from a verifiable CI build.
   Our Windows build runs on **Blacksmith** runners on GitHub Actions (needed
   for the 130 GB disk; GitHub's free Windows runner has 14 GB). Ask whether
   Blacksmith runners are accepted for origin verification.

## Draft answers (copy/adapt into the form)
**Project name:** Cybrsoft Browser

**Repository:** https://github.com/Cybrsoft/cybrsoft-browser

**Homepage / download page:** https://github.com/Cybrsoft/cybrsoft-browser
(releases: https://github.com/Cybrsoft/cybrsoft-browser/releases)

**License:** Mozilla Public License 2.0

**Short description:**
> Cybrsoft Browser is a privacy-first desktop web browser for Windows, built
> on Mozilla's Gecko engine as a soft fork of Firefox ESR. It ships with
> telemetry, studies and sponsored content turned off, needs no account, has
> no cloud sync, and keeps full Firefox extension compatibility. The fork is a
> small, public patch queue plus configuration on top of Mozilla's official
> ESR source, rebased with every ESR security release.

**What will be signed:** the Windows browser executable (`cybrsoft.exe`) and
the NSIS installer (`Cybrsoft-Browser-<version>-Setup.exe`), built by GitHub
Actions from this repository.

**Build process:**
> GitHub Actions workflow `.github/workflows/build-windows.yml`: downloads
> Mozilla's official Firefox ESR source tarball, verifies its SHA256 against
> Mozilla's published SHA256SUMS, applies the patch queue in `patches/`
> (currently one patch) and branding/config overlays from this repository,
> then builds with Mozilla's own toolchain (`mach`) and NSIS. Every release
> needs manual approval in SignPath.

**Team / roles:** solo maintainer.
- Committers and reviewers: Cybrsoft organization owners — https://github.com/orgs/Cybrsoft/people?query=role%3Aowner
- Approvers: Cybrsoft organization owners — same link

**Why code signing:** the unsigned build is flagged by SmartScreen and was
quarantined by Microsoft Defender on first run. Signing gives users a
verifiable link from the installer to this public repository.

**Contact:** use the GitHub account/email you want SignPath to reach.
(Use your project alias, not a personal address, if you prefer to keep it private.)
