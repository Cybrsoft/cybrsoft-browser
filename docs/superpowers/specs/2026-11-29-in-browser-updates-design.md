# In-browser updates — design

## Intent
The owner wants to update Cybrsoft from inside the browser (**Settings →
General → Updates, "Check for updates"**) instead of downloading a new setup
.exe for every version. Chosen 2026-11-29: Firefox's own updater with
Cybrsoft's own signing key (approach A).

## Goals
- Cybrsoft checks for updates, downloads them in the background and offers
  "Restart to update", exactly like Firefox. The Settings button works.
- An update is accepted **only** if it's signed with Cybrsoft's private key,
  which exists only as a GitHub Actions secret.
- Every published release (from the version that ships this onward) also
  publishes a signed update file and updates the update feed automatically.
  There are no manual release steps.

## Non-goals
- Partial (delta) updates: full update files only (about 80 MB each).
- Silent updates without a Windows elevation prompt: that needs code signing
  (SignPath), a separate project.
- Update channels other than one "release" channel.

## Anti-goals
- Accepting unsigned or Mozilla-signed update files, or any update from a
  host other than ours.
- The private key in the repo, in logs, in artifacts, in chat, or on any
  machine other than GitHub's secret store and the ephemeral CI runner.
- Publishing a feed that points at a file that failed verification.

## Approaches
- **A. Firefox's native updater with our key** (chosen).
- B. An update notice that links to the release page. Simpler, but no in-browser
  install and the Settings section doesn't work. Rejected by the owner.

## Decided

**1. Trust: our own signing keys.**
- Two RSA-4096 key pairs: primary, and secondary for rotation if the primary
  is lost or leaked.
- The public certificates are committed under `branding/cybrsoft/update-certs/`
  as `primary.der` and `secondary.der`. They're installed into the engine tree
  over `toolkit/mozapps/update/updater/release_primary.der` and
  `release_secondary.der`, which the build compiles into the updater for the
  `release` channel. It's a file overlay, like `theme-overrides`, and fails if
  the target is missing.
- Firefox on Windows always verifies update-file signatures, so builds then
  accept **only** files signed by our keys.
- The private keys are created **inside a one-time GitHub Actions workflow**
  (`setup-update-signing`). It stores them directly as repo secrets
  (`MAR_SIGNING_KEY_PRIMARY`, `MAR_SIGNING_KEY_SECONDARY`) and commits only the
  public certificates. Storing secrets from a workflow needs a short-lived
  fine-grained token from the owner (`Secrets: read/write`,
  `Contents: read/write`). The workflow refuses to run if the secrets already
  exist, so keys can't be replaced by accident.
- The build refuses to compile if the committed certificates are missing (an
  update-capable build without our keys would trust Mozilla's).

**2. Our own update channel identity.**
`MAR_CHANNEL_ID` and `ACCEPTED_MAR_CHANNEL_IDS` = `cybrsoft-release`, set in
`branding/cybrsoft/configure.sh` if the build reads them from there, else via
patch. A Firefox update file can never be applied to Cybrsoft, and the other
way round.

**3. Turning updates on.**
- Remove the `DisableAppUpdate` policy.
- Set `app.update.url` to
  `https://raw.githubusercontent.com/Cybrsoft/cybrsoft-browser/main/updates/release/update.xml`.
  A fixed URL: the feed always describes the newest release.
- Defaults stay Firefox's: check daily, download and install automatically.
  The user can change this in Settings.

**4. Publishing (release job, Linux runner).** After the setup .exe and
portable zip:
- Build a **full update file** from the portable zip with Mozilla's own
  update-packaging scripts (`tools/update-packaging/make_full_update.sh`
  from the pinned source tag).
- Sign it with the primary key, using Mozilla's `mar` tooling (exact tool
  chosen in the plan; it must produce signatures Firefox's updater accepts).
- **Verify** the signature against the committed `primary.der` before
  anything is published. A failure stops the release.
- Upload it as a release asset `Cybrsoft-Browser-<ver>.complete.mar`.
- Write `updates/release/update.xml` with:
  - `appVersion` and `buildID` from the zip's `application.ini`;
  - `displayVersion` = the Cybrsoft version;
  - `detailsURL` = the release page;
  - one complete patch: asset URL, size, SHA-512.

  Commit it to `main` from the job. A feed commit doesn't touch workflow files,
  so the built-in token may push it.
- If the signing secret is missing, the release still publishes the
  installer and zip, but **no** update file and **no** feed change. The notes
  say "in-browser update not available for this release".

**5. Behaviour on Windows.**
- Cybrsoft is installed in Program Files and isn't code-signed yet, so
  applying an update shows **one Windows elevation prompt** ("allow
  changes?") at restart. After SignPath signing, the maintenance service makes
  it silent; no design change is needed then.
- The first version with this feature has to be installed by hand once.
  Updates work from that version onward.

**6. Privacy.** The privacy policy lists:
- the daily update check (`raw.githubusercontent.com`), which sends no ID,
  only a plain request for the feed;
- update downloads (`github.com` / `objects.githubusercontent.com`).

**Version:** 0.7.0, with a CHANGELOG entry.

## Risks to verify in CI
- That the build reads the MAR channel IDs from our branding configure.sh
  (otherwise patch).
- That the signing tool's signatures pass Firefox's verification. The release
  job verifies them before publishing, and the first real update (0.7.0 →
  0.7.1) is the end-to-end proof.
- Known limitation: the feed is static, so a build with the same Firefox
  version but a different build ID from the feed's (e.g. a hand-made test build)
  would be offered the feed's build.

## Left to the builder
The signing/verification tool, workflow layout, feed-commit mechanics
(retry on push race), how the `application.ini` values are read, and doc
updates.
