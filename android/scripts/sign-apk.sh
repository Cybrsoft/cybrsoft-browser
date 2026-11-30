#!/usr/bin/env bash
# Sign the unsigned release APK.
# Usage: sign-apk.sh <unsigned.apk> <signed-output.apk>
# Uses the permanent Cybrsoft Android key when the repo secrets exist
# (ANDROID_KEYSTORE_B64 + ANDROID_KEYSTORE_PASSWORD, created by the one-time
# setup-update-signing workflow). Otherwise signs with a throwaway key and
# writes TEMP_KEY=1 to $GITHUB_ENV, so the release notes can say that a later
# build may need the app uninstalled first.
set -euo pipefail
IN="${1:?unsigned apk}"; OUTAPK="${2:?output apk}"
# apksigner/zipalign: newest build-tools in any SDK mach bootstrap or the runner has.
APKSIGNER="$( { for d in "${ANDROID_SDK_ROOT:-}" "${ANDROID_HOME:-}" "${HOME}/.mozbuild"; do
    [ -n "$d" ] && [ -d "$d" ] && find "$d" -type f -name apksigner -path '*/build-tools/*' 2>/dev/null
  done; } | sort -V | tail -n1 || true)"
[ -n "${APKSIGNER}" ] || { echo "ERROR: apksigner not found (looked in ANDROID_SDK_ROOT, ANDROID_HOME, ~/.mozbuild)"; exit 1; }
BT="$(dirname "${APKSIGNER}")"
# keytool: from PATH, else the JDK mach bootstrap installed.
KEYTOOL="$(command -v keytool || find "${HOME}/.mozbuild" -type f -name keytool -path '*/bin/*' 2>/dev/null | sort -V | tail -n1 || true)"
[ -n "${KEYTOOL}" ] || { echo "ERROR: keytool not found"; exit 1; }
# apksigner is a script that needs java on PATH.
command -v java >/dev/null || export PATH="$(dirname "${KEYTOOL}"):${PATH}"
echo "    build-tools: ${BT}"
echo "    keytool: ${KEYTOOL}"
work="$(mktemp -d)"; trap 'rm -rf "${work}"' EXIT
ks="${work}/cybrsoft.jks"; alias="cybrsoft"
if [ -n "${ANDROID_KEYSTORE_B64:-}" ] && [ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ]; then
  printf '%s' "${ANDROID_KEYSTORE_B64}" | base64 -d > "${ks}"
  export KSPASS="${ANDROID_KEYSTORE_PASSWORD}"
  echo "    signing with the permanent Cybrsoft Android key"
else
  export KSPASS="$(head -c 24 /dev/urandom | base64 | tr -dc 'A-Za-z0-9')"
  "${KEYTOOL}" -genkeypair -keystore "${ks}" -storepass "${KSPASS}" -keypass "${KSPASS}" -alias "${alias}" \
    -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Cybrsoft Browser (temporary test key)" >/dev/null
  echo "    signing with a TEMPORARY key (no ANDROID_KEYSTORE secrets yet)"
  [ -n "${GITHUB_ENV:-}" ] && echo "TEMP_KEY=1" >> "${GITHUB_ENV}"
fi
aligned="${work}/aligned.apk"
if "${BT}/zipalign" -c -p 4 "${IN}" >/dev/null 2>&1; then cp "${IN}" "${aligned}"; else "${BT}/zipalign" -p -f 4 "${IN}" "${aligned}"; fi
"${APKSIGNER}" sign --ks "${ks}" --ks-pass env:KSPASS --ks-key-alias "${alias}" --key-pass env:KSPASS --out "${OUTAPK}" "${aligned}"
"${APKSIGNER}" verify --print-certs "${OUTAPK}" | head -n 4
