#!/usr/bin/env bash
# Run the full build-independent test suite (what CI runs, runnable locally).
# Does NOT build Firefox — see docs/BUILD.md for that.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== shell syntax =="
for s in build/scripts/*.sh; do bash -n "$s"; done
echo "   ok"

echo "== fork-tooling self-test =="
bash build/scripts/selftest.sh >/dev/null || { echo "   FAIL (run build/scripts/selftest.sh)"; exit 1; }; echo "   ok"

echo "== node module tests =="
for t in tools/backup/test.mjs src/*/test.mjs branding/cybrsoft/modules/test*.mjs; do
  printf '   %-28s ' "$(basename "$(dirname "$t")")"
  if node "$t" >/dev/null; then echo "ok"; else echo "FAIL"; node "$t" | grep -E "FAIL|Error" | head -20; exit 1; fi
done

echo "== python tool tests =="
for t in tools/update/test_*.py android/tests/test_*.py; do
  printf '   %-28s ' "$(basename "$t" .py)"
  if python3 "$t" >/dev/null 2>&1; then echo "ok"; else echo "FAIL"; python3 "$t" 2>&1 | grep -E "FAIL|Error" | head -20; exit 1; fi
done

echo "== asset validation (JSON + HTML) =="
python3 tools/validate.py >/dev/null || { echo "   FAIL (run tools/validate.py)"; exit 1; }; echo "   ok"

echo
echo "ALL TESTS PASSED"
