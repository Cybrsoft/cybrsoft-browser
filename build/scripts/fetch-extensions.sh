#!/usr/bin/env bash
# Download the extensions pinned in config/extensions.lock and verify each
# against its SHA-256. A cached file is reused only if its hash still matches.
# Any download failure or hash mismatch is fatal: we never ship an unverified
# extension and never silently ship without one.
#
# Usage: build/scripts/fetch-extensions.sh [lockfile] [outdir]
#   defaults: config/extensions.lock  .cache/extensions
# Output: <outdir>/<add-on id>.xpi for every entry.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

LOCK="${1:-${CB_ROOT}/config/extensions.lock}"
OUT="${2:-${CB_ROOT}/.cache/extensions}"
[ -f "${LOCK}" ] || die "extension lock file not found: ${LOCK}"
mkdir -p "${OUT}"

sha() { sha256sum "$1" | awk '{print $1}'; }

n=0
while read -r id version url want extra || [ -n "${id:-}" ]; do
  case "${id}" in ''|'#'*) continue ;; esac
  [ -n "${want}" ] && [ -z "${extra:-}" ] || die "malformed line in ${LOCK} for '${id}' (want: id version url sha256)"
  dest="${OUT}/${id}.xpi"
  if [ -f "${dest}" ] && [ "$(sha "${dest}")" = "${want}" ]; then
    ok "${id} ${version} (cached, verified)"
  else
    log "Downloading ${id} ${version}"
    rm -f "${dest}" "${dest}.part"
    curl -fsSL --retry 4 --retry-delay 5 -o "${dest}.part" "${url}" \
      || { rm -f "${dest}.part"; die "download failed for ${id}: ${url}"; }
    got="$(sha "${dest}.part")"
    if [ "${got}" != "${want}" ]; then
      rm -f "${dest}.part"
      die "SHA-256 mismatch for ${id} ${version}
  expected ${want}
  got      ${got}"
    fi
    mv "${dest}.part" "${dest}"
    ok "${id} ${version} (downloaded, verified)"
  fi
  n=$((n+1))
done < "${LOCK}"

[ "${n}" -gt 0 ] || die "no extensions listed in ${LOCK}"
ok "${n} bundled extension(s) ready in ${OUT}"
