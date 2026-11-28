#!/usr/bin/env bash
# Apply the Cybrsoft patch queue + branding/pref overlay onto engine/.
#
# Usage: build/scripts/apply-patches.sh [--check]
#   --check   dry-run: report which patches apply cleanly, change nothing
#
# Order:
#   1. source patches from patches/series (via `git apply`)
#   2. install branding (with our default prefs) via install-branding.sh
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

[ -d "${CB_ENGINE_ABS}/.git" ] || die "engine/ not initialized. Run fetch-source.sh first."

CHECK=0
[ "${1:-}" = "--check" ] && CHECK=1

clean=0; fail=0; failed_list=""
log "Applying patch queue (check=${CHECK})"
while IFS= read -r p; do
  [ -z "${p}" ] && continue
  patch_path="${CB_PATCHES_ABS}/${p}"
  [ -f "${patch_path}" ] || die "series lists missing patch: ${p}"
  if err="$(git -C "${CB_ENGINE_ABS}" apply --check "${patch_path}" 2>&1)"; then
    if [ "${CHECK}" -eq 0 ]; then
      git -C "${CB_ENGINE_ABS}" apply "${patch_path}"
    fi
    clean=$((clean+1)); ok "clean: ${p}"
  elif git -C "${CB_ENGINE_ABS}" apply --check --ignore-whitespace "${patch_path}" 2>/dev/null; then
    # Usually a line-ending (CRLF) mismatch in the extracted tree.
    if [ "${CHECK}" -eq 0 ]; then
      git -C "${CB_ENGINE_ABS}" apply --ignore-whitespace "${patch_path}"
    fi
    clean=$((clean+1)); warn "applied ignoring whitespace (check line endings): ${p}"
  else
    fail=$((fail+1)); failed_list="${failed_list} ${p}"; warn "CONFLICT: ${p}"
    printf '%s\n' "${err}" | sed 's/^/        /' >&2
  fi
done <<EOF
$(read_series)
EOF

if [ "${CHECK}" -eq 0 ] && [ "${fail}" -eq 0 ]; then
  log "Installing overlay (branding + default prefs)"
  # Branding dir (browser/branding/cybrsoft). Our privacy defaults from
  # prefs/cybrsoft.js are appended to the branding prefs, which Firefox loads
  # as default prefs — so they are active in the build with no source patch.
  "${CB_SCRIPT_DIR}/install-branding.sh" "${CB_ENGINE_ABS}"
  # NOT YET WIRED: autoconfig/ (locked prefs). Needs cybrsoft.cfg shipped in
  # the install dir + defaults/pref/autoconfig.js via the package manifest
  # (a source patch). Tracked in docs/INTEGRATION.md.
  ok "overlays copied"
fi

echo "------------------------------------------------------------"
echo " patch queue: ${clean} clean, ${fail} conflicting"
[ -n "${failed_list}" ] && echo " conflicts:${failed_list}"
echo "------------------------------------------------------------"
[ "${fail}" -eq 0 ] || exit 2
