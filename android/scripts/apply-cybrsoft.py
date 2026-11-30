#!/usr/bin/env python3
"""Turn a Firefox for Android source tree into Cybrsoft Browser for Android.

Usage: apply-cybrsoft.py <firefox source dir>

1. Copies android/overlay/** over the tree (name, icons, logo; see
   tools/android/build-assets.py).
2. Applies exact text edits below. Every edit must match exactly the number of
   times stated, or the script fails, naming the file and edit. So a Mozilla
   change can't silently undo a Cybrsoft setting.
"""
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ANDROID = os.path.dirname(HERE)
FENIX_APP = "mobile/android/fenix/app"
SETTINGS = f"{FENIX_APP}/src/main/java/org/mozilla/fenix/utils/Settings.kt"

# (file, description, old, new, expected count)
EDITS = [
    # --- identity: our own app ID, so it installs next to Firefox ---
    (f"{FENIX_APP}/build.gradle", "application ID base",
     'applicationId "org.mozilla"\n',
     'applicationId "com.cybrsoft"\n', 1),
    (f"{FENIX_APP}/build.gradle", "release ID suffix + deep-link scheme",
     '            applicationIdSuffix ".firefox"\n            def deepLinkSchemeValue = "fenix"\n',
     '            applicationIdSuffix ".browser"\n            def deepLinkSchemeValue = "cybrsoft"\n', 1),
    (f"{FENIX_APP}/build.gradle", "shared user ID (Firefox's would block installing next to it)",
     '"sharedUserId": "org.mozilla.firefox.sharedID",',
     '"sharedUserId": "com.cybrsoft.browser.sharedID",', 2),
    # --- no telemetry, no crash reporting (compiled off) ---
    (f"{FENIX_APP}/build.gradle", "telemetry + crash reporting off",
     "    buildConfigField 'boolean', 'CRASH_REPORTING', 'true'\n    buildConfigField 'boolean', 'TELEMETRY', 'true'\n",
     "    buildConfigField 'boolean', 'CRASH_REPORTING', 'false'\n    buildConfigField 'boolean', 'TELEMETRY', 'false'\n", 1),
    # --- privacy defaults (user can still change them in Settings) ---
    (SETTINGS, "telemetry setting default off (also turns off studies + daily usage ping)",
     "            appContext.getPreferenceKey(R.string.pref_key_telemetry),\n            default = true,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_telemetry),\n            default = false,\n", 1),
    (SETTINGS, "HTTPS-only on",
     "            appContext.getPreferenceKey(R.string.pref_key_https_only),\n            default = false,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_https_only),\n            default = true,\n", 1),
    (SETTINGS, "standard tracking protection not default",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_standard_option),\n            true,\n",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_standard_option),\n            false,\n", 1),
    (SETTINGS, "strict tracking protection default",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_strict_default),\n            false,\n        )\n\n    val useCustomTrackingProtection",
     "            appContext.getPreferenceKey(R.string.pref_key_tracking_protection_strict_default),\n            true,\n        )\n\n    val useCustomTrackingProtection", 1),
    (SETTINGS, "no sponsored shortcuts",
     "            key = appContext.getPreferenceKey(R.string.pref_key_enable_contile),\n            default = true,\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_enable_contile),\n            default = false,\n", 1),
    (SETTINGS, "no sponsored stories",
     "            defaultValue = { homescreenSections[HomeScreenSection.POCKET_SPONSORED_STORIES] == true },\n",
     "            defaultValue = { false },\n", 1),
    (SETTINGS, "no sponsored suggestions",
     "            key = appContext.getPreferenceKey(R.string.pref_key_show_sponsored_suggestions),\n            defaultValue = { enableFxSuggest },\n",
     "            key = appContext.getPreferenceKey(R.string.pref_key_show_sponsored_suggestions),\n            defaultValue = { false },\n", 1),
]


def copy_overlay(src_root):
    overlay = os.path.join(ANDROID, "overlay")
    n = 0
    for dirpath, _, files in os.walk(overlay):
        for name in files:
            rel = os.path.relpath(os.path.join(dirpath, name), overlay)
            dest = os.path.join(src_root, rel)
            if not os.path.isdir(os.path.dirname(dest)):
                sys.exit(f"overlay target folder missing in Firefox source (moved upstream?): {os.path.dirname(rel)}")
            shutil.copyfile(os.path.join(dirpath, name), dest)
            n += 1
    return n


def apply_edits(src_root, edits=EDITS):
    problems = []
    for rel, what, old, new, count in edits:
        path = os.path.join(src_root, rel)
        if not os.path.isfile(path):
            problems.append(f"{rel}: file missing ({what})")
            continue
        with open(path, encoding="utf-8") as f:
            text = f.read()
        found = text.count(old)
        if found != count:
            problems.append(f"{rel}: expected {count} match(es) for '{what}', found {found}")
            continue
        with open(path, "w", encoding="utf-8") as f:
            f.write(text.replace(old, new))
    return problems


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: apply-cybrsoft.py <firefox source dir>")
    src = sys.argv[1]
    problems = apply_edits(src)
    if problems:
        sys.exit("Cybrsoft Android edits failed:\n  " + "\n  ".join(problems))
    n = copy_overlay(src)
    print(f"Cybrsoft Android: {len(EDITS)} edits applied, {n} overlay files copied")


if __name__ == "__main__":
    main()
