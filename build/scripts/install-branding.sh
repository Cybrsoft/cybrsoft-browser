#!/usr/bin/env bash
# Install Cybrsoft branding into the engine tree at browser/branding/cybrsoft.
#
# Firefox's --with-branding expects a complete branding directory (moz.build,
# jar.mn, icons, installer strings, prefs). Rather than hand-maintain all of
# that, we start from upstream's own *unofficial* branding (the set Mozilla
# provides for non-official builds) and overlay Cybrsoft's identity on top:
#
#   configure.sh          replaced with ours
#   locales/.../brand.ftl merged: every id we define replaces upstream's value
#   brand.properties      rewritten from the same names
#   branding.nsi          product/company/links rewritten to Cybrsoft
#   pref/firefox-branding.js
#                         upstream file, Mozilla URLs neutralised, then our
#                         branding prefs + prefs/cybrsoft.js appended
#                         (later pref() calls win, so ours take effect)
#
# Icons and images come from branding/cybrsoft/assets (generated from the
# official Cybrsoft logo by tools/branding/build-icons.py).
#
# Fails loudly if any Mozilla/Firefox/Nightly product name survives in the
# user-visible brand strings.
#
# Usage: build/scripts/install-branding.sh [engine_dir]
set -euo pipefail
. "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/common.sh"

ENGINE="${1:-${CB_ENGINE_ABS}}"
SRC="${CB_ROOT}/${CB_BRANDING_DIR}"
BASE="${ENGINE}/browser/branding/unofficial"
DEST="${ENGINE}/browser/branding/cybrsoft"
PROJECT_URL="https://github.com/Cybrsoft/cybrsoft-browser"

[ -d "${BASE}" ] || die "upstream unofficial branding not found at ${BASE}"
[ -d "${SRC}" ]  || die "Cybrsoft branding not found at ${SRC}"

log "Installing branding: ${BASE#${ENGINE}/} -> ${DEST#${ENGINE}/} (+ Cybrsoft overlay)"
rm -rf "${DEST}"
cp -R "${BASE}" "${DEST}"

# 1) configure.sh
log "  - configure.sh"
cp "${SRC}/configure.sh" "${DEST}/configure.sh"

# 1b) content overrides (e.g. the "Nightly" wordmark SVGs). Only files that
# already exist upstream are replaced, so jar.mn stays valid.
log "  - content overrides"
if [ -d "${SRC}/content" ]; then
  for f in "${SRC}/content/"*; do
    [ -f "${f}" ] || continue
    [ -f "${DEST}/content/${f##*/}" ] || die "content override ${f##*/} has no upstream counterpart in branding/unofficial/content"
    cp "${f}" "${DEST}/content/${f##*/}"
  done
fi

# 1c) generated brand images (tools/branding/build-icons.py): app icons, ICOs,
# Start tiles, About panel, installer bitmaps. Must replace an upstream file.
log "  - brand images"
if [ -d "${SRC}/assets" ]; then
  while IFS= read -r f; do
    rel="${f#${SRC}/assets/}"
    [ -f "${DEST}/${rel}" ] || die "asset ${rel} has no upstream counterpart in branding/unofficial"
    cp "${f}" "${DEST}/${rel}"
  done < <(find "${SRC}/assets" -type f)
fi
# Start-menu tile background colours to match the icons.
sed -i -E "s/BackgroundColor='[^']*'/BackgroundColor='#EE5A2F'/" "${DEST}/firefox.VisualElementsManifest.xml" 2>/dev/null || true
sed -i -E "s/BackgroundColor='[^']*'/BackgroundColor='#6B2FD6'/" "${DEST}/private_browsing.VisualElementsManifest.xml" 2>/dev/null || true
# About window: warm dark background matching about.png instead of Nightly purple.
if [ -f "${DEST}/content/aboutDialog.css" ]; then
  sed -i -e 's/#130829/#1B1210/g' -e 's/hsla(235, 43%, 10%, 0.5)/hsla(12, 25%, 8%, 0.5)/g' "${DEST}/content/aboutDialog.css"
fi

# 1d) theme overrides: Mozilla fox artwork elsewhere in the tree (trademark).
log "  - theme overrides (fox artwork)"
if [ -d "${SRC}/theme-overrides" ]; then
  while IFS= read -r f; do
    rel="${f#${SRC}/theme-overrides/}"
    [ -f "${ENGINE}/${rel}" ] || die "theme override ${rel}: target missing in engine (moved upstream?)"
    cp "${f}" "${ENGINE}/${rel}"
  done < <(find "${SRC}/theme-overrides" -type f)
fi

# 2) brand.ftl — merge by message id
log "  - brand.ftl (merge)"
UP_FTL="${DEST}/locales/en-US/brand.ftl"
OUR_FTL="${SRC}/locales/en-US/brand.ftl"
[ -f "${UP_FTL}" ] || die "upstream brand.ftl missing: ${UP_FTL}"
awk '
  FNR==NR {
    if ($0 ~ /^-?[A-Za-z][A-Za-z0-9_-]* = /) { id=$1; ours[id]=$0; order[++n]=id }
    next
  }
  {
    if ($0 ~ /^-?[A-Za-z][A-Za-z0-9_-]* = / && ($1 in ours)) { print ours[$1]; seen[$1]=1; next }
    print
  }
  END { for (i=1;i<=n;i++) if (!(order[i] in seen)) print ours[order[i]] }
' "${OUR_FTL}" "${UP_FTL}" > "${UP_FTL}.new"
mv "${UP_FTL}.new" "${UP_FTL}"

# Helper: value of an id in our brand.ftl
ftl_val() { sed -n "s/^$1 = //p" "${OUR_FTL}" | head -n1; }
SHORTER="$(ftl_val -brand-shorter-name)"
SHORT="$(ftl_val -brand-short-name)"
FULL="$(ftl_val -brand-full-name)"
VENDOR="$(ftl_val -vendor-short-name)"
for v in SHORTER SHORT FULL VENDOR; do
  [ -n "${!v}" ] || die "branding/cybrsoft brand.ftl is missing a value for ${v}"
done

# 3) brand.properties (legacy string bundle)
log "  - brand.properties"
PROPS="${DEST}/locales/en-US/brand.properties"
if [ -f "${PROPS}" ]; then
  sed -i -E \
    -e "s|^brandShorterName=.*|brandShorterName=${SHORTER}|" \
    -e "s|^brandShortName=.*|brandShortName=${SHORT}|" \
    -e "s|^brandFullName=.*|brandFullName=${FULL}|" \
    -e "s|^vendorShortName=.*|vendorShortName=${VENDOR}|" \
    "${PROPS}"
fi

# 4) branding.nsi (Windows installer)
log "  - branding.nsi"
NSI="${DEST}/branding.nsi"
if [ -f "${NSI}" ]; then
  sed -i -E \
    -e "s|^(!define BrandFullNameInternal +).*|\1\"${FULL}\"|" \
    -e "s|^(!define BrandFullName +).*|\1\"${FULL}\"|" \
    -e "s|^(!define CompanyName +).*|\1\"${VENDOR}\"|" \
    -e "s|^(!define URLInfoAbout +).*|\1\"${PROJECT_URL}\"|" \
    -e "s|^(!define HelpLink +).*|\1\"${PROJECT_URL}/issues\"|" \
    -e "s|^(!define URLStubDownload[A-Za-z0-9]* +).*|\1\"${PROJECT_URL}/releases\"|" \
    -e "s|^(!define URLManualDownload +).*|\1\"${PROJECT_URL}/releases\"|" \
    -e "s|^(!define URLSystemRequirements +).*|\1\"${PROJECT_URL}#readme\"|" \
    "${NSI}"
fi

# 5) Branding prefs: keep upstream structure, drop Mozilla URLs, append ours.
log "  - branding prefs"
PREF="${DEST}/pref/firefox-branding.js"
[ -f "${PREF}" ] || die "upstream branding prefs missing: ${PREF}"
sed -i -E "s#\"https?://[^\"]*mozilla\.(org|com)[^\"]*\"#\"${PROJECT_URL}/releases\"#g" "${PREF}"
{
  printf '\n// ===== Cybrsoft branding prefs (branding/cybrsoft/pref) =====\n'
  cat "${SRC}/pref/firefox-branding.js"
  if [ -f "${CB_ROOT}/${CB_PREFS_DIR}/cybrsoft.js" ]; then
    printf '\n// ===== Cybrsoft privacy defaults (prefs/cybrsoft.js) =====\n'
    cat "${CB_ROOT}/${CB_PREFS_DIR}/cybrsoft.js"
  fi
} >> "${PREF}"
# The pref file is run through the build preprocessor; a stray '#' line in our
# content would be interpreted as a directive.
if grep -nE '^\s*#' "${SRC}/pref/firefox-branding.js" "${CB_ROOT}/${CB_PREFS_DIR}/cybrsoft.js" 2>/dev/null; then
  die "pref overlays must not contain lines starting with '#' (preprocessor directives)"
fi

# 6) Guard: no Mozilla product names left in user-visible brand strings.
log "  - brand-name guard"
bad="$(grep -nE '^-?[A-Za-z].* = .*(Nightly|Firefox|Mozilla)' "${UP_FTL}" | grep -v '^[0-9]*:trademarkInfo' || true)"
[ -z "${bad}" ] || die "upstream brand names survived in brand.ftl:
${bad}"
if [ -f "${PROPS}" ] && grep -nE '(Nightly|Firefox|Mozilla)' "${PROPS}" | grep -v ':#'; then
  die "upstream brand names survived in brand.properties"
fi
if [ -f "${NSI}" ] && grep -nE '^!define (BrandFullName|BrandFullNameInternal|CompanyName) .*(Mozilla|mozilla|Firefox|Nightly)' "${NSI}"; then
  die "upstream brand names survived in branding.nsi"
fi
[ -f "${DEST}/moz.build" ] || die "branding dir has no moz.build"
for w in firefox-wordmark.svg about-wordmark.svg; do
  if [ -f "${DEST}/content/${w}" ] && ! grep -q "Cybrsoft" "${DEST}/content/${w}"; then
    die "content/${w} is still upstream's wordmark (shows \"Nightly\")"
  fi
done

ok "branding installed at browser/branding/cybrsoft"
