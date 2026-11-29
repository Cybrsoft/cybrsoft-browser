"""Tests for sign_digest.py. Run: python3 tools/update/test_sign_digest.py"""
import base64, hashlib, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SIGN = os.path.join(HERE, "sign_digest.py")
passed = failed = 0


def ok(cond, msg):
    global passed, failed
    if cond:
        passed += 1
        print("  ok  " + msg)
    else:
        failed += 1
        print("  FAIL " + msg)


print("sign_digest tests")
with tempfile.TemporaryDirectory() as t:
    keys = os.path.join(t, "keys")
    subprocess.run(["bash", os.path.join(ROOT, "build/scripts/gen-update-keys.sh"), keys],
                   check=True, capture_output=True)
    key = os.path.join(keys, "primary.key.pem")
    pub = os.path.join(keys, "primary.pub.pem")
    digest = hashlib.sha384(b"x").digest()
    sig = os.path.join(t, "sig")
    r = subprocess.run([sys.executable, SIGN, key, base64.b64encode(digest).decode(), sig],
                       capture_output=True, text=True)
    ok(r.returncode == 0, "signs a SHA-384 digest")
    ok("PRIVATE" not in r.stdout + r.stderr, "never prints key material")
    ok(os.path.getsize(sig) == 512, "output is 512 bytes (RSA-4096)")
    with open(os.path.join(t, "digest"), "wb") as f:
        f.write(digest)
    v = subprocess.run(["openssl", "pkeyutl", "-verify", "-pubin", "-inkey", pub,
                        "-pkeyopt", "digest:sha384", "-in", os.path.join(t, "digest"), "-sigfile", sig],
                       capture_output=True, text=True)
    ok(v.returncode == 0 and "Success" in v.stdout, "sign_digest round-trip verifies with openssl (PKCS#1 v1.5, SHA-384)")
    bad = subprocess.run([sys.executable, SIGN, key, base64.b64encode(b"short").decode(), os.path.join(t, "bad")],
                         capture_output=True, text=True)
    ok(bad.returncode != 0 and not os.path.exists(os.path.join(t, "bad")), "rejects a non-48-byte digest")
    garbage = subprocess.run([sys.executable, SIGN, key, "!!notbase64!!", os.path.join(t, "bad2")],
                             capture_output=True, text=True)
    ok(garbage.returncode != 0, "rejects invalid base64")

print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
