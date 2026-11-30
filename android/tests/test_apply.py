"""Tests for android/scripts/apply-cybrsoft.py. Run: python3 android/tests/test_apply.py"""
import importlib.util, os, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("apply", os.path.join(HERE, "..", "scripts", "apply-cybrsoft.py"))
apply = importlib.util.module_from_spec(spec); spec.loader.exec_module(apply)
passed = failed = 0
def ok(c, m):
    global passed, failed
    if c: passed += 1; print("  ok  " + m)
    else: failed += 1; print("  FAIL " + m)

print("apply-cybrsoft tests")
ok(all(old != new and count >= 1 for _, _, old, new, count in apply.EDITS), "every edit changes something and expects >= 1 match")
ok(all(new not in old for _, _, old, new, _ in apply.EDITS), "replacements don't contain their own pattern (no double-apply)")
with tempfile.TemporaryDirectory() as t:
    files = {}
    for rel, _, old, _, count in apply.EDITS:
        files.setdefault(rel, []).append(("// filler\n" + old) * count)
    for rel, parts in files.items():
        os.makedirs(os.path.dirname(os.path.join(t, rel)), exist_ok=True)
        open(os.path.join(t, rel), "w").write("\n".join(parts))
    ok(apply.apply_edits(t) == [], "all edits apply on a matching tree")
    texts = {rel: open(os.path.join(t, rel)).read() for rel in files}
    ok(all(texts[rel].count(new) >= count and old not in texts[rel] for rel, _, old, new, count in apply.EDITS), "old text replaced by new text")
    probs = apply.apply_edits(t)
    ok(len(probs) == len(apply.EDITS) and all("found 0" in p for p in probs), "second run refuses (nothing matches)")
    try:
        apply.copy_overlay(t)
        ok(False, "overlay into a tree without the release res folders fails")
    except SystemExit as e:
        ok("missing" in str(e), "overlay into a tree without the release res folders fails")
print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
