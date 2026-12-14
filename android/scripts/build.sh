#!/usr/bin/env bash
# Build Cybrsoft Browser for Android on a Linux CI runner.
#   1. shallow-clone Mozilla's Firefox source at FENIX_TAG
#   2. apply Cybrsoft branding + privacy edits (apply-cybrsoft.py), add uBlock Origin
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

stage "bundle uBlock Origin (pinned, hash-checked: config/extensions.lock)"
# Same file desktop ships. fetch-extensions.sh fails on any download or SHA-256 mismatch.
bash "${REPO}/build/scripts/fetch-extensions.sh" "${REPO}/config/extensions.lock" "${REPO}/.cache/extensions"
ASSETS="${SRC}/mobile/android/fenix/app/src/main/assets/extensions"
mkdir -p "${ASSETS}"
cp "${REPO}/.cache/extensions/${CB_UBLOCK_ID}.xpi" "${ASSETS}/${CB_UBLOCK_ID}.xpi"
ls -l "${ASSETS}" | sed 's/^/    /'
export MOZCONFIG="${REPO}/android/mozconfig"
cd "${SRC}"

stage "mach bootstrap (artifact mode)"
./mach --no-interactive bootstrap --application-choice=mobile_android_artifact_mode

stage "mach build (GeckoView from Mozilla artifacts)"
./mach build

stage "gradle assembleRelease"
# Memory: CI runners have 16 GB. Stop the Gradle daemon left by "mach build",
# compile Kotlin inside Gradle (no second multi-GB Kotlin daemon), and run at
# most 2 tasks at once. Run 1 was killed for lack of memory without this.
./mach gradle --stop >/dev/null 2>&1 || true
free -m | sed 's/^/    /'
./mach gradle --max-workers=2 -Pkotlin.compiler.execution.strategy=in-process \
  :fenix:assembleRelease -PdisableDebugSigning
df -h "${SRC}" | tail -1

stage "find APK"
mapfile -t apks < <(find "${SRC}/objdir-cybrsoft-android" -path '*fenix*' -path '*/outputs/apk/release/*' -name '*.apk' | sort)
printf '    %s\n' "${apks[@]:-none}"
apk=""
for a in "${apks[@]}"; do case "$a" in *arm64*|*universal*) apk="$a"; break;; esac; done
[ -n "${apk}" ] || apk="${apks[0]:-}"
[ -n "${apk}" ] || { echo "no release APK produced"; exit 1; }

stage "check uBlock Origin is in the APK"
want="$(awk -v id="${CB_UBLOCK_ID}" '$1==id {print $4}' "${REPO}/config/extensions.lock")"
got="$(unzip -p "${apk}" "assets/extensions/${CB_UBLOCK_ID}.xpi" | sha256sum | awk '{print $1}')"
echo "    want ${want}"
echo "    got  ${got}"
[ -n "${want}" ] && [ "${got}" = "${want}" ] || { echo "uBlock Origin missing from the APK or not the pinned file"; exit 1; }

stage "sign APK"
mkdir -p "${OUT}"
bash "${REPO}/android/scripts/sign-apk.sh" "${apk}" "${OUT}/Cybrsoft-Browser-Android-${CB_ANDROID_VERSION}-arm64.apk"
( cd "${OUT}" && sha256sum Cybrsoft-Browser-Android-*.apk > SHA256SUMS-android.txt && cat SHA256SUMS-android.txt )
stage "done"
