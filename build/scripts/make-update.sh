#!/usr/bin/env bash
# Build, sign and verify the full update file (MAR) for this build.
# Runs on the Windows build host after `package.sh zip`.
#
# Usage: build/scripts/make-update.sh <cybrsoft-version> <signing-key.pem>
# Output: <objdir>/dist/update/Cybrsoft-Browser-<version>.complete.mar
#
# 1. `mach repackage mar`: Mozilla's own packaging (make_full_update.sh +
#    the in-tree mar.exe) turns the portable zip into an unsigned MAR for the
#    cybrsoft-release channel.
# 2. Sign: mozilla-releng's `mar` tool (pinned) computes the digest with the
#    signature placeholder; tools/update/sign_digest.py signs it; `mar
#    --add-signature` injects it. The key is only read, never printed.
# 3. Verify TWICE before anything is published:
#    - signmar.exe -D primary.der -v   (Firefox's own verification code)
#    - mar -v -k primary.pub.pem       (mozilla-releng tool)
#    Any failure aborts: no update file is produced.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

VER="${1:?usage: make-update.sh <cybrsoft-version> <signing-key.pem>}"
KEY="${2:?usage: make-update.sh <cybrsoft-version> <signing-key.pem>}"
MARDOR_VERSION="3.2.1"
CERTS="${CB_ROOT}/${CB_BRANDING_DIR}/update-certs"
[ -f "${KEY}" ] || die "signing key not found"
[ -f "${CERTS}/primary.der" ] && [ -f "${CERTS}/primary.pub.pem" ] || die "update-certs missing (run setup-update-signing)"

export MOZCONFIG="${CB_ROOT}/${CB_MOZCONFIG}"
cd "${CB_ENGINE_ABS}"
d="$(ls -d obj-*/ 2>/dev/null | head -n1 | sed 's:/$::')"
[ -n "${d}" ] || die "no obj-* directory — build first"
zip="$(ls "${d}"/dist/cybrsoft-*.win64.zip 2>/dev/null | head -n1)"
[ -n "${zip}" ] || die "portable zip missing — run package.sh zip first"
marbin="$(ls "${d}"/dist/host/bin/mar.exe "${d}"/dist/host/bin/mar 2>/dev/null | head -n1)"
[ -n "${marbin}" ] || die "in-tree mar tool not found under ${d}/dist/host/bin"
signmar="$(find "${d}" -name 'signmar.exe' -type f 2>/dev/null | head -n1)"
[ -n "${signmar}" ] || die "signmar.exe not found in ${d} (needed to verify with Firefox's own code)"

win() { cygpath -m "$1" 2>/dev/null || printf '%s' "$1"; }
out="${d}/dist/update"
rm -rf "${out}"; mkdir -p "${out}"
unsigned="${out}/unsigned.mar"
signed="${out}/Cybrsoft-Browser-${VER}.complete.mar"

log "Packaging update file (mach repackage mar)"
./mach repackage mar --input "$(win "${zip}")" --mar "$(win "${marbin}")" \
  --output "$(win "${unsigned}")" --arch x86_64 --mar-channel-id cybrsoft-release
[ -s "${unsigned}" ] || die "mach repackage mar produced no file"

log "Installing mozilla-releng mar ${MARDOR_VERSION}"
venv="${d}/update-venv"
rm -rf "${venv}"
python3 -m venv "${venv}"
vpy="$(ls "${venv}/Scripts/python.exe" "${venv}/bin/python" 2>/dev/null | head -n1)"
[ -n "${vpy}" ] || die "venv python not found"
"${vpy}" -m pip install --quiet --disable-pip-version-check "mar==${MARDOR_VERSION}"
mardor="$(ls "${venv}/Scripts/mar.exe" "${venv}/bin/mar" 2>/dev/null | head -n1)"
[ -n "${mardor}" ] || die "mozilla-releng mar tool not installed"

log "Signing"
digest="$("${mardor}" --hash sha384 "$(win "${unsigned}")")"
sig="${out}/sig.bin"
"${vpy}" "$(win "${CB_ROOT}/tools/update/sign_digest.py")" "$(win "${KEY}")" "${digest}" "$(win "${sig}")"
"${mardor}" --add-signature "$(win "${unsigned}")" "$(win "${signed}")" "$(win "${sig}")"
rm -f "${sig}" "${unsigned}"

log "Verifying with Firefox's signmar"
"${signmar}" -D "$(win "${CERTS}/primary.der")" -v "$(win "${signed}")" \
  || { rm -f "${signed}"; die "signmar rejected the signature — not publishing an update"; }
log "Verifying with mozilla-releng mar"
"${mardor}" -k "$(win "${CERTS}/primary.pub.pem")" -v "$(win "${signed}")" \
  || { rm -f "${signed}"; die "mar -v rejected the signature — not publishing an update"; }
"${mardor}" -T "$(win "${signed}")" | head -n 12 || true

ls -la "${signed}"
ok "signed update file: ${signed}"
