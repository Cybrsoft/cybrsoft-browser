#!/usr/bin/env bash
# Build Cybrsoft Browser for Android on a Linux CI runner.
#   1. shallow-clone Mozilla's Firefox source at FENIX_TAG
#   2. apply Cybrsoft branding + privacy edits (apply-cybrsoft.py)
#   3. ./mach bootstrap (Android SDK, JDK) for artifact mode
#   4. ./mach build  (GeckoView from Mozilla's prebuilt parts for this revision)
#   5. ./mach gradle :fenix:assembleRelease (unsigned release APK)
#   6. sign-apk.sh -> out/Cybrsoft-Browser-Android-<ver>-arm64.apk
# Each stage prints "=== STAGE: name" so the status report can say where it stopped.
set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
. "${REPO}/android/config.sh"
SRC="${CB_ANDROID_SRC:-${HOME}/firefox-android}"
OUT="${REPO}/out"
stage() { echo; echo "=== STAGE: $*"; date -u +"    %H:%M:%S UTC"; }

stage "clone Firefox source (${FENIX_TAG})"
if [ ! -d "${SRC}/.git" ]; then
  git clone --quiet --depth 1 --branch "${FENIX_TAG}" "${FIREFOX_GIT}" "${SRC}"
fi
git -C "${SRC}" log -1 --format='    %H %s'
df -h "${SRC}" | tail -1

stage "apply Cybrsoft edits"
python3 "${REPO}/android/scripts/apply-cybrsoft.py" "${SRC}"
export MOZCONFIG="${REPO}/android/mozconfig"
cd "${SRC}"

stage "mach bootstrap (artifact mode)"
./mach --no-interactive bootstrap --application-choice=mobile_android_artifact_mode

stage "mach build (GeckoView from Mozilla artifacts)"
./mach build

stage "gradle assembleRelease"
./mach gradle :fenix:assembleRelease -PdisableDebugSigning
df -h "${SRC}" | tail -1

stage "find APK"
mapfile -t apks < <(find "${SRC}/objdir-cybrsoft-android" -path '*fenix*' -path '*/outputs/apk/release/*' -name '*.apk' | sort)
printf '    %s\n' "${apks[@]:-none}"
apk=""
for a in "${apks[@]}"; do case "$a" in *arm64*|*universal*) apk="$a"; break;; esac; done
[ -n "${apk}" ] || apk="${apks[0]:-}"
[ -n "${apk}" ] || { echo "no release APK produced"; exit 1; }

stage "sign APK"
mkdir -p "${OUT}"
bash "${REPO}/android/scripts/sign-apk.sh" "${apk}" "${OUT}/Cybrsoft-Browser-Android-${CB_ANDROID_VERSION}-arm64.apk"
( cd "${OUT}" && sha256sum Cybrsoft-Browser-Android-*.apk > SHA256SUMS-android.txt && cat SHA256SUMS-android.txt )
stage "done"
