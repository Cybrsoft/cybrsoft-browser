"""Tests for make_feed.py. Run: python3 tools/update/test_make_feed.py"""
import hashlib, os, subprocess, sys, tempfile, zipfile
import xml.etree.ElementTree as ET

HERE = os.path.dirname(os.path.abspath(__file__))
FEED = os.path.join(HERE, "make_feed.py")
passed = failed = 0


def ok(cond, msg):
    global passed, failed
    if cond:
        passed += 1
        print("  ok  " + msg)
    else:
        failed += 1
        print("  FAIL " + msg)


def run(*args):
    return subprocess.run([sys.executable, FEED, *args], capture_output=True, text=True)


print("make_feed tests")
with tempfile.TemporaryDirectory() as t:
    zp = os.path.join(t, "cybrsoft.zip")
    with zipfile.ZipFile(zp, "w") as z:
        z.writestr("cybrsoft/application.ini", "[App]\nVendor=Cybrsoft\nName=Cybrsoft\nVersion=153.7.0\nBuildID=20261129120000\n")
        z.writestr("cybrsoft/cybrsoft.exe", "x")
    mar = os.path.join(t, "Cybrsoft-Browser-0.7.0.complete.mar")
    with open(mar, "wb") as f:
        f.write(b"MAR1" + os.urandom(1000))
    out = os.path.join(t, "update.xml")
    url = "https://github.com/Cybrsoft/cybrsoft-browser/releases/download/v0.7.0/Cybrsoft-Browser-0.7.0.complete.mar"
    details = "https://github.com/Cybrsoft/cybrsoft-browser/releases/tag/v0.7.0?a=1&b=2"
    r = run("--zip", zp, "--mar", mar, "--version", "0.7.0", "--url", url, "--details", details, "--out", out)
    ok(r.returncode == 0, "writes a feed")
    root = ET.parse(out).getroot()
    ok(root.tag == "updates" and len(root) == 1, "XML parses: one <update>")
    u = root[0]
    ok(u.get("type") == "minor" and u.get("appVersion") == "153.7.0" and u.get("buildID") == "20261129120000",
       "update: type, appVersion and buildID from application.ini")
    ok(u.get("displayVersion") == "0.7.0" and u.get("detailsURL") == details, "displayVersion = Cybrsoft version; detailsURL escaped correctly")
    ok("&amp;" in open(out).read(), "values are XML-escaped in the file")
    p = u.find("patch")
    data = open(mar, "rb").read()
    ok(p is not None and p.get("type") == "complete" and p.get("URL") == url, "patch: complete + URL")
    ok(p.get("size") == str(len(data)) and p.get("hashFunction") == "sha512" and p.get("hashValue") == hashlib.sha512(data).hexdigest(),
       "patch: size and sha512")

    bad = os.path.join(t, "bad.zip")
    with zipfile.ZipFile(bad, "w") as z:
        z.writestr("cybrsoft/cybrsoft.exe", "x")
    r = run("--zip", bad, "--mar", mar, "--version", "0.7.0", "--url", url, "--details", details, "--out", os.path.join(t, "x.xml"))
    ok(r.returncode != 0 and not os.path.exists(os.path.join(t, "x.xml")), "missing application.ini is an error, no feed written")
    r = run("--zip", zp, "--mar", mar, "--version", "0.7", "--url", url, "--details", details, "--out", os.path.join(t, "y.xml"))
    ok(r.returncode != 0, "rejects a version that isn't major.minor.patch")
    r = run("--zip", zp, "--mar", mar, "--version", "0.7.0", "--url", "http://insecure/x.mar", "--details", details, "--out", os.path.join(t, "z.xml"))
    ok(r.returncode != 0, "rejects a non-https update URL")

print(f"{passed} passed, {failed} failed")
sys.exit(1 if failed else 0)
