# In-browser updates

Cybrsoft Browser updates itself with Firefox's own updater:
1. It checks for updates once a day (or when you click **Settings → General →
   Updates → Check for updates**).
2. It downloads an update in the background.
3. It offers **Restart to update**.

## How updates stay trustworthy
- **Signed with Cybrsoft's key.** Every update file (`.complete.mar`) is signed
  with Cybrsoft's private key. The browser carries the matching public
  certificates (`branding/cybrsoft/update-certs/`, compiled into the updater),
  so it rejects any file not signed by that key: Firefox's updates, or anything
  from anyone else. The update files also carry Cybrsoft's own update-channel
  ID (`cybrsoft-release`), so a Firefox update file can never apply.
- **The private keys exist only in this repo's GitHub secrets**
  (`MAR_SIGNING_KEY_PRIMARY`, `MAR_SIGNING_KEY_SECONDARY`).
  - They were created on GitHub's machine by a one-time workflow and stored
    directly as secrets.
  - Nobody has seen them.
  - During a release build they exist only briefly in the build machine's temp
    folder.
- **Every update file is checked twice before it's published:** once with
  Firefox's own verification code (`signmar.exe`, built from the same source),
  and once with Mozilla release engineering's `mar` tool. If either check
  fails, the release ships without an in-browser update and its notes say so.

## What's published per release
- `Cybrsoft-Browser-<version>.complete.mar`: a release asset (the full update).
- `updates/release/update.xml` on `main`: the **feed**. Every browser checks it
  (`app.update.url`). It always describes the newest release.

The release job does both automatically (`.github/workflows/build-windows.yml`).

## Windows prompt
Cybrsoft is installed in Program Files. Until its programs are code-signed
(SignPath, see `SIGNING.md`), applying an update shows **one Windows "Do you
want to allow this app to make changes?" prompt** at restart. Once the builds
are signed, Firefox's maintenance service applies updates silently.

## Privacy
- **The daily check** asks `raw.githubusercontent.com` for the feed: a plain
  request with no ID and no information about you.
- **Downloads** come from `github.com` / `objects.githubusercontent.com`.

See `PRIVACY_POLICY.md`.

## One-time setup (done once per repository)
Creates the signing keys. Builds refuse to compile until it's done, because an
update-capable build without our certificates would trust Mozilla's.

1. **Create a token.** Click your profile picture → **Settings** →
   **Developer settings** → **Personal access tokens** → **Fine-grained tokens**
   → **Generate new token**.
   - **Resource owner:** Cybrsoft.
   - **Repository access:** only `cybrsoft-browser`.
   - **Expiration:** 1 day.
   - **Repository permissions → Secrets: Read and write.**
   - Generate it and copy it. If the organization asks to approve the token,
     approve it under **Cybrsoft → Settings → Personal access tokens → Pending
     requests**.
2. **Store the token as a secret.** In the repo, go to **Settings** →
   **Secrets and variables** → **Actions** → **New repository secret**. Name
   it `UPDATE_SETUP_TOKEN` and paste the token.
3. **Run the workflow.** Go to **Actions** → **setup-update-signing** →
   **Run workflow**. It:
   - creates the keys;
   - stores them as `MAR_SIGNING_KEY_PRIMARY` / `MAR_SIGNING_KEY_SECONDARY`;
   - commits the public certificates.

   It refuses to run again once the keys exist.
4. **Clean up.** Delete the `UPDATE_SETUP_TOKEN` secret, and delete the token in
   your developer settings.

Then run **build-windows** with "Publish" ticked. The first version with
updates has to be installed by hand once. Every later version arrives inside
the browser.

## If a key is ever lost or leaked
The secondary key exists for this. Its certificate is already in every
installed browser.
1. Sign the next release with the secondary key (swap the secret used by the
   "Build signed update file" step).
2. In that release, replace the leaked or lost certificate with a new one, so
   later releases can rotate back.

Never delete both secrets: installed browsers could then only be updated by
reinstalling.
