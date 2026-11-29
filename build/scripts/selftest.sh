#!/usr/bin/env bash
# Self-test for the fork tooling's logic that CAN run without the Firefox source:
#   - config loads and derives the source URL
#   - series parsing ignores comments/blanks
#   - the patch-apply conflict detection (git apply --check) behaves correctly
#     on a known-good and a known-bad patch
#
# This does NOT build Firefox. It proves the plumbing that fetch/apply/rebase
# rely on. Runs anywhere with bash + git.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

pass=0; fail=0
check() { if eval "$2"; then ok "$1"; pass=$((pass+1)); else warn "FAILED: $1"; fail=$((fail+1)); fi; }

log "1) config loads and derives source URL"
check "CB_FIREFOX_VERSION set"      '[ -n "${CB_FIREFOX_VERSION}" ]'
check "source URL ends in .tar.xz"  'case "${CB_SOURCE_URL}" in *.source.tar.xz) true;; *) false;; esac'

log "1b) Cybrsoft version has release notes"
check "CB_VERSION is major.minor.patch" 'printf "%s" "${CB_VERSION:-}" | grep -qE "^[0-9]+\.[0-9]+\.[0-9]+$"'
check "CHANGELOG.md has a section for CB_VERSION" 'bash "${CB_ROOT}/build/scripts/release-notes.sh" >/dev/null 2>&1'

log "2) series parsing skips comments/blanks; every listed patch exists"
check "series has no comment/blank entries" '! read_series | grep -qE "^\s*(#|$)"'
missing=0
while IFS= read -r p; do [ -z "$p" ] && continue; [ -f "${CB_PATCHES_ABS}/$p" ] || { warn "missing: $p"; missing=1; }; done <<EOF2
$(read_series)
EOF2
check "all series entries exist under patches/" '[ "${missing}" = "0" ]'

log "3) patch conflict detection on a synthetic tree"
SB="${CB_ROOT}/.cache/selftest"; rm -rf "${SB}"; mkdir -p "${SB}"
git -C "${SB}" init -q
printf 'line1\nline2\nline3\n' > "${SB}/file.txt"
git -C "${SB}" add -A
git -C "${SB}" -c user.name=t -c user.email=t@t commit -q -m base

# good patch: change line2 against the current content
printf 'line1\nCHANGED\nline3\n' > "${SB}/file.txt"
git -C "${SB}" diff > "${SB}/good.patch"
git -C "${SB}" checkout -q -- file.txt

# bad patch: expects content that doesn't exist -> must be reported as conflict
cat > "${SB}/bad.patch" <<'EOF'
diff --git a/file.txt b/file.txt
index 0000000..1111111 100644
--- a/file.txt
+++ b/file.txt
@@ -1,3 +1,3 @@
 line1
-DOES_NOT_EXIST
+whatever
 line3
EOF

check "good patch applies clean"    'git -C "${SB}" apply --check "${SB}/good.patch" 2>/dev/null'
check "bad patch is detected as conflict" '! git -C "${SB}" apply --check "${SB}/bad.patch" 2>/dev/null'
rm -rf "${SB}"

log "4) bundled extensions: pinned fetch + hash verification"
FX="${CB_ROOT}/.cache/selftest-ext"; rm -rf "${FX}"; mkdir -p "${FX}/out"
printf 'fake xpi payload\n' > "${FX}/test.xpi"
GOOD="$(sha256sum "${FX}/test.xpi" | awk '{print $1}')"
URL="file://${FX}/test.xpi"
printf '# fixture\n\n  test@x 1.0 %s %s  \n' "${URL}" "${GOOD}" > "${FX}/good.lock"
printf 'test@x 1.0 %s %s\n' "${URL}" "0000000000000000000000000000000000000000000000000000000000000000" > "${FX}/bad.lock"
FETCH="${CB_ROOT}/build/scripts/fetch-extensions.sh"
check "good hash fetches" \
  'bash "${FETCH}" "${FX}/good.lock" "${FX}/out" >/dev/null 2>&1 && [ -f "${FX}/out/test@x.xpi" ]'
rm -f "${FX}/out/"*
check "wrong hash fails and leaves nothing" \
  '! bash "${FETCH}" "${FX}/bad.lock" "${FX}/out" >/dev/null 2>&1 && [ ! -e "${FX}/out/test@x.xpi" ] && [ ! -e "${FX}/out/test@x.xpi.part" ]'
printf 'stale garbage\n' > "${FX}/out/test@x.xpi"
check "stale cache is replaced" \
  'bash "${FETCH}" "${FX}/good.lock" "${FX}/out" >/dev/null 2>&1 && [ "$(sha256sum "${FX}/out/test@x.xpi" | awk "{print \$1}")" = "${GOOD}" ]'
check "real lock pins exactly uBlock Origin" \
  '[ "$(grep -vE "^\s*(#|$)" "${CB_ROOT}/config/extensions.lock" | awk "{print \$1}")" = "uBlock0@raymondhill.net" ]'
rm -rf "${FX}"

log "5) in-browser updates: signing identity + config"
UK="${CB_ROOT}/.cache/selftest-keys"; rm -rf "${UK}"
GEN="${CB_ROOT}/build/scripts/gen-update-keys.sh"
check "gen-update-keys makes matching key + cert" \
  'bash "${GEN}" "${UK}" >/dev/null 2>&1 &&
   [ "$(openssl x509 -inform DER -in "${UK}/primary.der" -noout -pubkey 2>/dev/null)" = "$(openssl pkey -in "${UK}/primary.key.pem" -pubout 2>/dev/null)" ] &&
   openssl x509 -inform DER -in "${UK}/secondary.der" -noout -text 2>/dev/null | grep -q "Public-Key: (4096 bit)" &&
   [ "$(cat "${UK}/primary.pub.pem")" = "$(openssl pkey -in "${UK}/primary.key.pem" -pubout 2>/dev/null)" ]'
check "gen-update-keys refuses a non-empty outdir" '! bash "${GEN}" "${UK}" >/dev/null 2>&1'
rm -rf "${UK}"
check "mozconfig sets cybrsoft-release channel ids" \
  'grep -q "^ac_add_options MAR_CHANNEL_ID=cybrsoft-release$" "${CB_ROOT}/${CB_MOZCONFIG}" && grep -q "^ac_add_options ACCEPTED_MAR_CHANNEL_IDS=cybrsoft-release$" "${CB_ROOT}/${CB_MOZCONFIG}"'
check "policies.json no longer disables app update" '! grep -q DisableAppUpdate "${CB_ROOT}/distribution/policies.json"'
check "branding pref sets app.update.url to the feed" \
  'grep -q "^pref(\"app.update.url\", \"https://raw.githubusercontent.com/Cybrsoft/cybrsoft-browser/main/updates/release/update.xml\");" "${CB_ROOT}/${CB_BRANDING_DIR}/pref/firefox-branding.js"'

echo "------------------------------------------------------------"
echo " selftest: ${pass} passed, ${fail} failed"
echo "------------------------------------------------------------"
[ "${fail}" -eq 0 ]
