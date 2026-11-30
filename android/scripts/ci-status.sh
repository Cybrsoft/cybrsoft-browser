#!/usr/bin/env bash
# Write the Android build's status to branch ci/android-status (status.md), so a
# build can be followed without GitHub's web UI.
# Usage: ci-status.sh <state> [log file]
#   state: "running" (heartbeat during the build) or the final result.
# Called every few minutes while the build runs, so even a runner that is
# killed outright (out of memory/disk) leaves a recent report behind.
set -uo pipefail
STATE="${1:-unknown}"
LOG="${2:-${RUNNER_TEMP:-/tmp}/android-build.log}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
d="$(mktemp -d)"
{
  echo "# build-android status"
  echo "- state: ${STATE}"
  echo "- run: ${GITHUB_SERVER_URL:-}/${GITHUB_REPOSITORY:-}/actions/runs/${GITHUB_RUN_ID:-} (attempt ${GITHUB_RUN_ATTEMPT:-})"
  echo "- commit: ${GITHUB_SHA:-}"
  echo "- written: $(date -u +%FT%TZ)"
  echo "- build: ${BUILD:-}"
  echo "- publish: ${PUBLISH:-} ${RELEASE:-}"
  echo "- last stage: $(grep '^=== STAGE:' "$LOG" 2>/dev/null | tail -n1 | sed 's/^=== STAGE: //')"
  echo
  echo "## Machine"
  echo '```'
  free -m 2>/dev/null
  df -h / /mnt 2>/dev/null
  echo "-- biggest processes (RSS MB)"
  ps -eo rss=,comm= --sort=-rss 2>/dev/null | head -n 6 | awk '{printf "%7d  %s\n", $1/1024, $2}'
  echo "-- memory samples (time used/total MB, swap used MB)"
  grep '^\[mem\]' "$LOG" 2>/dev/null | tail -n 30
  echo '```'
  echo
  echo "## Errors (grep)"
  echo '```'
  grep -nE "(^|[^a-z])(error|FAILURE|failed|Exception|What went wrong|Killed|OutOfMemory)" "$LOG" 2>/dev/null | grep -vi "warning" | tail -n 60
  echo '```'
  echo
  echo "## Last 200 log lines"
  echo '```'
  tail -n 200 "$LOG" 2>/dev/null
  echo '```'
} > "$d/status.md"
ls "${REPO}/out" > "$d/out-files.txt" 2>/dev/null || true
cd "$d" || exit 0
git init -q -b ci/android-status
git config user.name "Cybrsoft CI"
git config user.email "273514969+BenDaDev@users.noreply.github.com"
git add -A && git commit -q -m "build-android ${GITHUB_RUN_ID:-}: ${STATE}"
if [ -n "${GH_TOKEN:-}" ] && [ -n "${GITHUB_REPOSITORY:-}" ]; then
  git push -f "https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" HEAD:ci/android-status 2>&1 \
    | sed "s/${GH_TOKEN}/***/g" | tail -n 3 || echo "status push failed"
fi
rm -rf "$d"
exit 0
