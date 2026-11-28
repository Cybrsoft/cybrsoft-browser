#!/usr/bin/env bash
# Fetch and verify the pinned Firefox ESR source, then git-init it as the
# pristine baseline so patches can be applied and rebases diffed with git.
#
# Usage: build/scripts/fetch-source.sh [--force]
#   --force   re-extract even if engine/ already exists
#
# Produces: engine/  (the extracted Firefox source tree, GIT-IGNORED)
#           a single baseline commit tagged "upstream/<version>esr"
#
# NOTE: this downloads ~500 MB and extracts to a large tree. Not run in CI by
#       default. The actual mach build needs ~40 GB and Windows (see docs/BUILD.md).
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

FORCE=0
[ "${1:-}" = "--force" ] && FORCE=1

require curl tar git xz

if [ -d "${CB_ENGINE_ABS}" ] && [ "${FORCE}" -eq 0 ]; then
  die "engine/ already exists. Use --force to re-extract, or rebase.sh to move versions."
fi
rm -rf "${CB_ENGINE_ABS}"
mkdir -p "${CB_ROOT}/.cache"

TARBALL="${CB_ROOT}/.cache/${CB_SOURCE_TARBALL}"
log "Downloading ${CB_SOURCE_TARBALL}"
log "  from ${CB_SOURCE_URL}"
curl -fSL --retry 4 --retry-delay 3 -o "${TARBALL}" "${CB_SOURCE_URL}" \
  || die "download failed: ${CB_SOURCE_URL}"

# Integrity: Mozilla publishes SHA256SUMS alongside releases. Verify when present.
SUMS_URL="${CB_SOURCE_BASEURL}/${CB_FIREFOX_VERSION}${CB_UPSTREAM_CHANNEL}/SHA256SUMS"
if curl -fSL --retry 3 -o "${CB_ROOT}/.cache/SHA256SUMS" "${SUMS_URL}" 2>/dev/null; then
  EXPECT="$(grep "source/${CB_SOURCE_TARBALL}\$" "${CB_ROOT}/.cache/SHA256SUMS" | awk '{print $1}' | head -1)"
  if [ -n "${EXPECT}" ]; then
    ACTUAL="$(sha256sum "${TARBALL}" | awk '{print $1}')"
    [ "${EXPECT}" = "${ACTUAL}" ] || die "SHA256 mismatch! expected ${EXPECT} got ${ACTUAL}"
    ok "SHA256 verified"
  else
    [ "${CB_ALLOW_UNVERIFIED:-0}" = "1" ] || die "no SHA256 entry for ${CB_SOURCE_TARBALL} in Mozilla's SHA256SUMS — refusing to build unverified source (set CB_ALLOW_UNVERIFIED=1 to override locally)"
    warn "no SHA256 entry for ${CB_SOURCE_TARBALL}; CB_ALLOW_UNVERIFIED=1 — building UNVERIFIED source"
  fi
else
  [ "${CB_ALLOW_UNVERIFIED:-0}" = "1" ] || die "could not fetch Mozilla's SHA256SUMS — refusing to build unverified source (set CB_ALLOW_UNVERIFIED=1 to override locally)"
  warn "could not fetch SHA256SUMS; CB_ALLOW_UNVERIFIED=1 — building UNVERIFIED source"
fi

log "Extracting (this takes a while)"
# MSYS2 tools on Windows sometimes fail to fork ("Loaded to different address
# ... Cannot fork: Resource temporarily unavailable") — a known, random MSYS
# issue (run #23). So: decompress with xz on its own (tar then never has to
# fork a child), and retry each step a few times on a clean slate.
retry() {
  local n=1 max=4
  until "$@"; do
    [ "${n}" -ge "${max}" ] && return 1
    warn "attempt ${n}/${max} failed: $* — retrying in $((n * 5))s"
    sleep $((n * 5)); n=$((n + 1))
  done
}
TARFILE="${TARBALL%.xz}"
unpack_xz()  { rm -f "${TARFILE}"; xz -dkc "${TARBALL}" > "${TARFILE}"; }
unpack_tar() { rm -rf "${CB_ENGINE_ABS}"; mkdir -p "${CB_ENGINE_ABS}"; tar -xf "${TARFILE}" -C "${CB_ENGINE_ABS}" --strip-components=1; }
retry unpack_xz  || die "decompressing ${CB_SOURCE_TARBALL} failed repeatedly"
retry unpack_tar || die "extracting ${TARFILE##*/} failed repeatedly"
rm -f "${TARFILE}"

log "Initializing pristine baseline in engine/"
git -C "${CB_ENGINE_ABS}" init -q
git -C "${CB_ENGINE_ABS}" add -A
git -C "${CB_ENGINE_ABS}" -c user.name="${CB_VENDOR}" -c user.email="build@cybrsoft.invalid" \
    commit -q -m "pristine Firefox ${CB_FIREFOX_VERSION}esr"
git -C "${CB_ENGINE_ABS}" tag "upstream/${CB_FIREFOX_VERSION}esr"
ok "engine/ ready at Firefox ${CB_FIREFOX_VERSION}esr (baseline tagged)"
