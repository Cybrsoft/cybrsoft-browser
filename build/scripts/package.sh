#!/usr/bin/env bash
# Package a built Cybrsoft Browser on the Windows build host.
#
# Usage: build/scripts/package.sh [zip|installer|all]   (default: all)
#   zip        portable package  -> engine/obj-*/dist/cybrsoft-<ver>.en-US.win64.zip
#   installer  NSIS setup .exe   -> engine/obj-*/dist/cybrsoft-<ver>.en-US.win64.installer.exe
#              (needs the zip; not UPX-packed, to avoid antivirus false positives)
#
# Both steps FAIL loudly; nothing is silently skipped. Code-signing is a
# separate step (see docs/SIGNING.md); unsigned output triggers SmartScreen.
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

WHAT="${1:-all}"
export MOZCONFIG="${CB_ROOT}/${CB_MOZCONFIG}"
cd "${CB_ENGINE_ABS}"

objdir() { ls -d obj-*/ 2>/dev/null | head -n1 | sed 's:/$::'; }

do_zip() {
  local d0; d0="$(objdir)"
  [ -n "${d0}" ] || die "no obj-* directory — build first"
  # Enterprise policies (AI off, no password manager, no Firefox Accounts,
  # search default...). Packaged via package-manifest's @RESPATH@/distribution/*.
  log "Installing distribution/policies.json"
  python3 -c "import json,sys; json.load(open(sys.argv[1]))" "${CB_ROOT}/distribution/policies.json" \
    || die "distribution/policies.json is not valid JSON"
  mkdir -p "${d0}/dist/bin/distribution"
  cp "${CB_ROOT}/distribution/policies.json" "${d0}/dist/bin/distribution/policies.json"
  # Bundled extensions (config/extensions.lock): pinned + SHA-256 verified,
  # installed into each profile on start-up from distribution/extensions.
  log "Installing bundled extensions"
  "${CB_ROOT}/build/scripts/fetch-extensions.sh"
  local ext="${d0}/dist/bin/distribution/extensions"
  rm -rf "${ext}"; mkdir -p "${ext}"
  cp "${CB_ROOT}/.cache/extensions/"*.xpi "${ext}/" 2>/dev/null || true
  ls "${ext}"/*.xpi >/dev/null 2>&1 || die "no bundled extensions were installed into ${ext}"
  ls -la "${ext}"
  log "Packaging portable zip (mach package)"
  ./mach package
  local d; d="$(objdir)"
  ls -la "${d}/dist/"*.zip
  ok "portable package built under ${d}/dist/"
}

find_mozmake() {
  local c
  for c in "${MOZBUILD_STATE_PATH:-}/mozmake/mozmake.exe" \
           "$(cygpath -u "${USERPROFILE:-}" 2>/dev/null)/.mozbuild/mozmake/mozmake.exe" \
           "${HOME}/.mozbuild/mozmake/mozmake.exe"; do
    [ -x "${c}" ] && { echo "${c}"; return 0; }
  done
  command -v mozmake || command -v make || return 1
}

do_installer() {
  # The NSIS `installer` target lives in browser/installer/windows (makensis.mk);
  # there is no top-level `installer` target, so `mach build installer` fails.
  # It repackages the portable zip (ZIP_IN), so run `zip` first.
  local d mk zip zip_in; d="$(objdir)"
  zip="$(ls "${d}"/dist/cybrsoft-*.win64.zip 2>/dev/null | head -n1)"
  [ -n "${zip}" ] || die "portable zip missing — run package.sh zip first"
  # ZIP_IN is normally injected by Mozilla's l10n/automation makefiles
  # (browser/locales/Makefile.in calls `make -C ../installer/windows
  # ZIP_IN=... installer`); without it makensis.mk errors out (run #24).
  # Absolute path, in C:/... form so the Windows python in the recipe reads it.
  zip_in="$(cygpath -m "$(cd "$(dirname "${zip}")" && pwd)/$(basename "${zip}")" 2>/dev/null || echo "$(cd "$(dirname "${zip}")" && pwd)/$(basename "${zip}")")"
  mk="$(find_mozmake)" || die "mozmake not found (mach bootstrap installs it)"
  log "Building NSIS installer from ${zip_in}"
  # UPX= : do not UPX-pack the installer. UPX-packed executables are a classic
  # antivirus false-positive trigger, and the size saving doesn't matter here.
  "${mk}" -C "${d}/browser/installer/windows" installer "ZIP_IN=${zip_in}" UPX=
  # makensis.mk writes $(DIST)/$(PKG_PATH)$(PKG_INST_BASENAME).exe, PKG_PATH empty.
  if ! ls "${d}"/dist/cybrsoft-*.installer.exe >/dev/null 2>&1; then
    warn "no cybrsoft-*.installer.exe in ${d}/dist — contents:"
    ls -la "${d}/dist" >&2 || true
    die "installer was not produced"
  fi
  ls -la "${d}"/dist/cybrsoft-*.installer.exe
  ok "installer built in ${d}/dist/"
}

case "${WHAT}" in
  zip)       do_zip ;;
  installer) do_installer ;;
  all)       do_zip; do_installer ;;
  *)         die "usage: package.sh [zip|installer|all]" ;;
esac
