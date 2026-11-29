#!/usr/bin/env bash
# Print the CHANGELOG.md section for a Cybrsoft version (default: CB_VERSION).
# Fails if the section is missing or empty, so a release can't ship without
# notes. Usage: build/scripts/release-notes.sh [version] [changelog]
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

VER="${1:-${CB_VERSION}}"
FILE="${2:-${CB_ROOT}/CHANGELOG.md}"
[ -f "${FILE}" ] || die "changelog not found: ${FILE}"
notes="$(awk -v v="${VER}" '
  /^## / { if (found) exit; split($0, a, " "); if (a[2] == v) { found = 1; next } }
  found { print }
' "${FILE}" | sed -e '/./,$!d')"
[ -n "${notes//[[:space:]]/}" ] || die "CHANGELOG.md has no \"## ${VER}\" section (bump CB_VERSION and add one)"
printf '%s\n' "${notes}"
