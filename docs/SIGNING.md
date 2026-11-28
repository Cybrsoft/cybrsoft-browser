# Code signing (Windows)

## Why Windows flags the build
Every Cybrsoft Browser build is a brand-new `.exe` with **no publisher
signature** and no download history. Windows treats that as suspicious:

- **SmartScreen** shows "Windows protected your PC" (More info → Run anyway).
- **Microsoft Defender** may quarantine `cybrsoft.exe` as an unknown app
  (observed on the first CI build, 2026-11-28).

That isn't a virus, and Defender can't be "fixed" from inside the program. The
real fix is a **code-signing certificate**: signed binaries carry a verified
publisher, and SmartScreen reputation builds up on the certificate instead of
starting from zero with every build.

What we already do to avoid needless false positives:
- The installer is **not UPX-packed** (`package.sh` passes `UPX=`). UPX
  compression is a classic antivirus trigger.
- Builds come only from Mozilla's official source tarball, checked against its
  SHA256, built on CI from a public commit (the run is linked from each release).

## Chosen route: SignPath Foundation (free, no credit card)
[SignPath Foundation](https://signpath.org) provides free code-signing
certificates to open-source projects and signs from CI, so the private key
never touches our machines. It fits the project constraints (no card, no paid
certificate).

Requirements were checked on <https://signpath.org/terms> (2026-11-28). The
full checklist and draft application answers are in
[`SIGNPATH_APPLICATION.md`](SIGNPATH_APPLICATION.md). Highlights:
- MPL-2.0 ✅, already released ⏳ (first pre-release), MFA on GitHub + SignPath ⏳
- A **"Code signing policy"** section on the home page with fixed wording,
  team roles and a privacy statement (drafted in `README.md`)
- For modified upstream software they expect a **visible fork** of upstream
  (e.g. a GitHub fork); we use Mozilla's signed tarball + a patch queue, so
  ask them whether that's acceptable
- Only sign **our own** binaries. Sign `cybrsoft.exe` and the installer;
  upstream libraries (NSS, etc.) may be included unsigned. Signed files'
  product name/version metadata must be consistent

**Open question to ask SignPath when applying:** their origin verification
trusts specific build platforms. Our Windows builds run on **Blacksmith**
runners (a third-party runner on GitHub Actions). Confirm these are accepted;
if not, the signing step may need to move to a GitHub-hosted runner (the
signing itself is small — only the build needs the big disk).

The application involves a review. There is no faster free option without a
credit card (Azure Trusted Signing and commercial certificates require payment).

## Wiring (already in `build-windows.yml`, dormant until configured)
Signing runs automatically once the secret exists; nothing else changes.

1. In SignPath, create a project and two **artifact configurations**:
   - `binaries` — a zip of `*.exe` / `*.dll` from `dist/bin`. Sign only the
     Cybrsoft-branded files (`cybrsoft.exe`, plus others whose ProductName is
     "Cybrsoft Browser") with Authenticode and a product-name/version metadata
     restriction. These are signed **before** packaging, so the installed
     `cybrsoft.exe` is signed, not just the installer.
   - `installer` — a zip containing `cybrsoft-*.installer.exe`: sign it.
2. In GitHub → repo **Settings → Secrets and variables → Actions**:
   - Secret `SIGNPATH_API_TOKEN`
   - Variables `SIGNPATH_ORGANIZATION_ID`, `SIGNPATH_PROJECT_SLUG`,
     `SIGNPATH_SIGNING_POLICY_SLUG`
3. Run **build-windows**. The release notes state whether the build is signed.

⚠️ The SignPath steps have **not run yet** (no account). Expect a fix-up on the
first signed run.

## Until then: report false positives to Microsoft
Free, no account needed: <https://www.microsoft.com/wdsi/filesubmission>
→ "Home customer" → upload `cybrsoft.exe` (and the setup `.exe`) → mark as
*incorrectly detected*. Clearing usually takes a day or two and applies to
everyone. It has to be repeated for new unsigned builds, which is why signing
is the real fix.
