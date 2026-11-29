# In-Browser Updates Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cybrsoft updates itself through Firefox's updater, and accepts only update files (MARs) signed with Cybrsoft's own key.

**Architecture:**
- **Setup (one-time workflow):** creates two RSA-4096 key pairs and stores the private keys as repo secrets. It commits the public certificates (DER) and public keys (PEM).
- **Build:** `install-branding.sh` overlays our certificates onto `release_primary.der` and `release_secondary.der`. The mozconfig sets the MAR channel IDs.
- **Build job (Windows):** makes the full MAR with `mach repackage mar`, signs it with Mozilla's `mar` tool (hash → sign the digest → inject), and verifies it with Firefox's own `signmar.exe` and with `mar -v`.
- **Release job:** uploads the MAR, writes `updates/release/update.xml` and commits it to `main`.

**Tech Stack:** bash (MozillaBuild/Ubuntu), Python 3 + `cryptography`, `mar==3.2.1` (mozilla-releng build-mar), Firefox's in-tree `mar.exe`, `signmar.exe` and `mach repackage mar`, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-29-in-browser-updates-design.md`

## Global Constraints
- Channel IDs: `MAR_CHANNEL_ID=cybrsoft-release`, `ACCEPTED_MAR_CHANNEL_IDS=cybrsoft-release`.
- Feed URL (pref `app.update.url`): `https://raw.githubusercontent.com/Cybrsoft/cybrsoft-browser/main/updates/release/update.xml`.
- Secrets: `MAR_SIGNING_KEY_PRIMARY` and `MAR_SIGNING_KEY_SECONDARY` (PEM). Setup token secret: `UPDATE_SETUP_TOKEN`.
- Public files go in `branding/cybrsoft/update-certs/`: `primary.der`, `secondary.der`, `primary.pub.pem`, `secondary.pub.pem`.
- MAR asset name: `Cybrsoft-Browser-<ver>.complete.mar`. Hash in the feed: SHA-512.
- The private key never goes to stdout, logs or artifacts. On the runner it's written to `$RUNNER_TEMP` and deleted in an `always()` step.
- No feed update unless the MAR passed **both** verifications. A missing secret means no MAR and no feed change, and the release notes say so.
- Version **0.7.0**.

## Review Focus
- **Setup workflow run twice.** It must refuse, never overwrite existing keys. Pinned in T1: the script checks the secret list first, and a test covers `gen-update-keys.sh` refusing an existing out dir.
- **Signature over the wrong bytes.** The digest must come from `mar --hash` (which inserts the signature placeholder) and must not be computed from the raw file. Pinned in T2: `signmar.exe -v` is the gate in CI. Locally, a sign/verify round-trip test of `sign_digest.py`.
- **Feed with the wrong buildID or appVersion.** Users would be offered a bogus update or none. Pinned in T3: feed tests read a real `application.ini` fixture.
- **Push race when committing the feed.** Pinned in T3: fetch/rebase/push retry loop, 4 attempts.
- **Builds before setup has run.** `install-branding` must fail with a clear "run setup-update-signing first" message. Pinned in T1: install-branding against the fake engine without certs.

---

### Task 1: Signing identity (key generation, setup workflow, build config)
**Files:**
- Create: `build/scripts/gen-update-keys.sh` (`<outdir>` → `{primary,secondary}.{key.pem,der,pub.pem}`; refuses if outdir has files)
- Create: `.github/workflows/setup-update-signing.yml`
- Modify:
  - `build/scripts/install-branding.sh`: overlay `update-certs/*.der` onto `toolkit/mozapps/update/updater/release_{primary,secondary}.der`; die if either is missing ("run the setup-update-signing workflow first").
  - `build/mozconfig.windows`: add the channel ID options.
  - `branding/cybrsoft/pref/firefox-branding.js`: set `app.update.url`.
  - `distribution/policies.json` and `distribution/README.md`: remove `DisableAppUpdate`.
  - `build/scripts/selftest.sh`: tests.

- [ ] **Step 1: Selftest section 5 (failing):**
  - `gen-update-keys makes matching key + cert`: openssl shows the DER cert's public key equals the key's public key, and the cert is RSA 4096.
  - `gen-update-keys refuses a non-empty outdir`.
  - `mozconfig sets cybrsoft-release channel ids`.
  - `policies.json no longer disables app update`.
  - `branding pref sets app.update.url to the feed`.
- [ ] **Step 2:** Run `bash build/scripts/selftest.sh`. Expected: those FAIL.
- [ ] **Step 3:** Implement. The setup workflow:
  - is `workflow_dispatch`, with `GH_TOKEN` = `secrets.UPDATE_SETUP_TOKEN`;
  - fails if the token is missing or if either key secret already exists (`gh secret list`);
  - runs `gen-update-keys.sh "$RUNNER_TEMP/keys"`;
  - runs `gh secret set NAME < file` for each private key;
  - copies only the `.der` and `.pub.pem` files to `branding/cybrsoft/update-certs/`;
  - commits ("Add update-signing public certificates") and pushes with the built-in token (needs `contents: write`; it touches no workflow files);
  - shreds the keys in an `always()` step.
- [ ] **Step 4:** Run the selftest (all pass), and `install-branding.sh` against the fake engine:
  - Without `update-certs` it fails with the setup message.
  - With test certs from `gen-update-keys.sh` in a temp copy it passes, and the fake engine's `release_primary.der` equals ours. (Add `toolkit/mozapps/update/updater/release_{primary,secondary}.der` placeholders to the scratch fake engine.)
- [ ] **Step 5:** Commit.

### Task 2: Make, sign and verify the update file in the build job
**Files:**
- Create: `tools/update/sign_digest.py` (`<key.pem> <digest_b64> <out.sig>`: RSA PKCS#1 v1.5 over a **prehashed** SHA-384 digest; writes 512 raw bytes; never prints key material)
- Create: `tools/update/test_sign_digest.py` (run by `tools/run-tests.sh`)
- Create: `build/scripts/make-update.sh` (`<cybrsoft-version> <key.pem file>`)
- Modify: `.github/workflows/build-windows.yml` (steps after "Upload installer")

`make-update.sh` does, in order:
1. `./mach repackage mar --input <dist zip> --mar <dist/host/bin/mar.exe> --output <dist/update/unsigned.mar> --arch x86_64 --mar-channel-id cybrsoft-release`
2. Create a venv and `pip install mar==3.2.1`.
3. `mar --hash sha384 unsigned.mar` → digest.
4. `sign_digest.py`.
5. `mar --add-signature unsigned.mar signed.mar sig`.
6. Verify with `signmar.exe -D update-certs/primary.der -v signed.mar` (find `signmar.exe` under the objdir; die if absent) **and** `mar -v signed.mar -k update-certs/primary.pub.pem`.
7. Move the result to `dist/update/Cybrsoft-Browser-<ver>.complete.mar`.

CI:
- Step "Build signed update file" runs if `secrets.MAR_SIGNING_KEY_PRIMARY != ''`. It writes the key to `$RUNNER_TEMP`, then runs the script via MozillaBuild bash.
- An `always()` step deletes the key.
- Upload artifact `cybrsoft-update`.
- Output `update=true|false`.

- [ ] **Step 1: Tests (failing):**
  - `sign_digest round-trip`: generate a key with `gen-update-keys.sh`, sign `sha384(b"x")`, verify with `openssl pkeyutl -verify -pubin -inkey pub.pem -pkeyopt digest:sha384` → OK.
  - `rejects a non-48-byte digest`.
  - `output is 512 bytes`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `sign_digest.py`, `make-update.sh` and the workflow steps.
- [ ] **Step 4:** Run the tests; `bash -n` `make-update.sh`; parse the workflow YAML.
- [ ] **Step 5:** Commit.

### Task 3: Feed generation and publishing in the release job
**Files:**
- Create: `tools/update/make_feed.py` (`--zip <portable zip> --mar <mar> --version <cyb ver> --url <asset url> --details <release url> --out <update.xml>`: reads `App/Version` and `App/BuildID` from the zip's `*/application.ini`; writes size and SHA-512 of the MAR)
- Create: `tools/update/test_make_feed.py`
- Modify: `.github/workflows/build-windows.yml` (release job), `tools/run-tests.sh`

- [ ] **Step 1: Tests (failing), with a fixture zip containing `cybrsoft/application.ini` (Version=153.7.0, BuildID=20261129120000) and a fake mar:**
  - The XML parses.
  - `update` has `type="minor"`, `appVersion="153.7.0"`, `buildID="20261129120000"` and `displayVersion="0.7.0"`.
  - `patch` has `type="complete"`, the URL, the correct size, `hashFunction="sha512"` and the correct hash.
  - A missing `application.ini` is an error.
  - Values are XML-escaped.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. In the release job, if `needs.build.outputs.update == 'true'`:
  - upload the MAR as an asset;
  - `make_feed.py`;
  - check out `main` into a separate dir, write `updates/release/update.xml`, commit "Update feed: <ver>", push with a 4-try fetch/rebase loop;
  - the notes get "Updates: available in the browser (Settings → General)" or "not available for this release".
- [ ] **Step 4:** Run `bash tools/run-tests.sh`. Expected: pass. Parse the YAML.
- [ ] **Step 5:** Commit.

### Task 4: Docs, privacy, version
**Files:**
- Create: `docs/UPDATES.md` (how it works, one-time setup with exact clicks, key rotation, the UAC note)
- Modify: `docs/PRIVACY_POLICY.md` (rows for the update check and the download)
- Modify: `branding/cybrsoft/README.md`
- Modify: `docs/ROADMAP.md` and `docs/PROJECT_STATUS.md`
- Modify: `config/cybrsoft.conf` (0.7.0) and `CHANGELOG.md`

- [ ] **Step 1:** Write the docs. Bump the version and add the changelog section.
- [ ] **Step 2:** Run `bash tools/run-tests.sh` (ALL TESTS PASSED).
- [ ] **Step 3:** Commit and push.
