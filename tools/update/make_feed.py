"""Write Cybrsoft's update feed (update.xml) for one release.

Usage: make_feed.py --zip <portable zip> --mar <signed .complete.mar>
                    --version <cybrsoft version> --url <https MAR URL>
                    --details <release page URL> --out <update.xml>

appVersion and buildID come from the build's own application.ini (inside the
portable zip), so Firefox's updater compares against exactly what users run.
displayVersion is the Cybrsoft version shown in the browser's update UI.
"""
import argparse
import configparser
import hashlib
import os
import re
import sys
import zipfile
from xml.sax.saxutils import quoteattr


def app_ini(zip_path):
    with zipfile.ZipFile(zip_path) as z:
        names = [n for n in z.namelist() if re.fullmatch(r"[^/]+/application\.ini", n)]
        if not names:
            sys.exit("application.ini not found at the top level of the zip")
        text = z.read(names[0]).decode("utf-8")
    cp = configparser.ConfigParser(interpolation=None)
    cp.read_string(text)
    try:
        return cp["App"]["Version"], cp["App"]["BuildID"]
    except KeyError as e:
        sys.exit(f"application.ini is missing {e}")


def main():
    ap = argparse.ArgumentParser()
    for a in ("zip", "mar", "version", "url", "details", "out"):
        ap.add_argument("--" + a, required=True)
    args = ap.parse_args()
    if not re.fullmatch(r"\d+\.\d+\.\d+", args.version):
        sys.exit("version must be major.minor.patch")
    for u in (args.url, args.details):
        if not u.startswith("https://"):
            sys.exit(f"URL must be https: {u}")
    app_version, build_id = app_ini(args.zip)
    if not re.fullmatch(r"\d{14}", build_id):
        sys.exit(f"unexpected BuildID: {build_id}")
    h = hashlib.sha512()
    size = 0
    with open(args.mar, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
            size += len(chunk)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        "<updates>\n"
        f"  <update type=\"minor\" displayVersion={quoteattr(args.version)} appVersion={quoteattr(app_version)}"
        f" platformVersion={quoteattr(app_version)} buildID={quoteattr(build_id)} detailsURL={quoteattr(args.details)}>\n"
        f"    <patch type=\"complete\" URL={quoteattr(args.url)} size=\"{size}\" hashFunction=\"sha512\" hashValue=\"{h.hexdigest()}\"/>\n"
        "  </update>\n"
        "</updates>\n"
    )
    tmp = args.out + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(xml)
    os.replace(tmp, args.out)
    print(f"feed: {args.version} (app {app_version}, build {build_id}), {size} bytes")


if __name__ == "__main__":
    main()
