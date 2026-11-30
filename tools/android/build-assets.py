#!/usr/bin/env python3
"""Generate Cybrsoft branding for the Android app (Fenix release variant).

Writes into android/overlay/mobile/android/fenix/app/src/release/res/, replacing
every Firefox image Mozilla ships in that folder (same names and sizes):
  mipmap-*/ic_launcher(.webp, _round.webp)   legacy launcher icons
  drawable/ic_launcher_foreground.xml       adaptive icon foreground (the B)
  drawable/ic_launcher_monochrome.xml       themed-icon layer
  values/colors.xml                         adaptive icon background (orange)
  drawable-*/ic_logo_wordmark_{normal,private}.webp  home-screen logo + name
  drawable-nodpi/ic_wordmark_{text_normal,text_private,logo}.webp
  drawable-*/fenix_search_widget.webp       search widget background

Run: python3 tools/android/build-assets.py   (needs Playwright + Pillow)
"""
import json
import os
import subprocess
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RES = os.path.join(ROOT, "android/overlay/mobile/android/fenix/app/src/release/res")
RENDER = os.path.join(ROOT, "tools/branding/render.cjs")
WORDMARK = os.path.join(ROOT, "branding/cybrsoft/logo/cybrsoft-wordmark.svg")

ORANGE = "#EE5A2F"
YELLOW = "#F0CD72"
B_PATH = "M58.5 12 H72.8 A6.15 6.15 0 0 1 72.8 24.3 H58.5 M72.8 24.3 A6.25 6.25 0 0 1 72.8 36.8 H58.5"
DENSITY = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}


def b_svg(size, round_icon=False):
    shape = (f'<circle cx="32" cy="32" r="32" fill="{ORANGE}"/>' if round_icon
             else f'<rect width="64" height="64" rx="14" fill="{ORANGE}"/>')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="{size}" height="{size}">{shape}'
            f'<g transform="translate(32 32) scale(1.45) translate(-69.2 -24.4)">'
            f'<path d="{B_PATH}" fill="none" stroke="{YELLOW}" stroke-width="3.4"/></g></svg>')


def wordmark_svg(color):
    with open(WORDMARK, encoding="utf-8") as f:
        svg = f.read()
    return svg.replace(f'stroke="{YELLOW}"', f'stroke="{color}"')


def lockup_svg(text_color, w, h):
    """B icon + 'Cybrsoft' wordmark side by side, transparent background."""
    with open(WORDMARK, encoding="utf-8") as f:
        inner = f.read()
    path = inner[inner.index("<path"):inner.index("</svg>")].replace(f'stroke="{YELLOW}"', f'stroke="{text_color}"')
    # Wordmark viewBox is 5 10 207 28.5; it is scaled to fit the space right of the
    # icon (with a small margin), and never taller than 64% of the height.
    k = min(h * 0.64 / 28.5, (w - h * 1.0 - h * 0.08) / 207)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<g transform="translate(0 {h * 0.1}) scale({h * 0.8 / 64})">{b_svg(64)[b_svg(64).index(">") + 1:-6]}</g>'
            f'<g transform="translate({h * 1.0} {(h - 28.5 * k) / 2}) scale({k}) translate(-5 -10)">{path}</g></svg>')


def widget_svg(w, h):
    r = h / 2
    icon = h * 0.62
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<rect width="{w}" height="{h}" rx="{r}" fill="#F9F9FB"/>'
            f'<g transform="translate({(h - icon) / 2} {(h - icon) / 2}) scale({icon / 64})">{b_svg(64)[b_svg(64).index(">") + 1:-6]}</g></svg>')


def vector_b(color, scale):
    """Android vector drawable: the B centred in a 108dp adaptive-icon canvas."""
    return f'''<?xml version="1.0" encoding="utf-8"?>
<!-- Cybrsoft B mark (tools/android/build-assets.py). Generated; do not edit. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
  <group android:translateX="54" android:translateY="54" android:scaleX="{scale}" android:scaleY="{scale}">
    <group android:translateX="-69.2" android:translateY="-24.4">
      <path
          android:pathData="{B_PATH}"
          android:fillColor="#00000000"
          android:strokeColor="{color}"
          android:strokeWidth="3.4"/>
    </group>
  </group>
</vector>
'''


def main():
    jobs, outputs = [], []
    with tempfile.TemporaryDirectory() as t:
        def job(svg, w, h, dest):
            svg_path = os.path.join(t, f"{len(jobs)}.svg")
            png_path = os.path.join(t, f"{len(jobs)}.png")
            with open(svg_path, "w", encoding="utf-8") as f:
                f.write(svg)
            jobs.append({"svg": svg_path, "png": png_path, "w": int(round(w)), "h": int(round(h))})
            outputs.append((png_path, dest))

        for d, f in DENSITY.items():
            px = int(48 * f)
            job(b_svg(px), px, px, f"mipmap-{d}/ic_launcher.webp")
            job(b_svg(px, round_icon=True), px, px, f"mipmap-{d}/ic_launcher_round.webp")
            w, h = int(277 * f / 1), int(80 * f)
            job(lockup_svg("#000000", w, h), w, h, f"drawable-{d}/ic_logo_wordmark_normal.webp")
            job(lockup_svg("#FFFFFF", w, h), w, h, f"drawable-{d}/ic_logo_wordmark_private.webp")
            if d != "xxxhdpi":
                ww, wh = int(338 * f), int(60 * f)
                job(widget_svg(ww, wh), ww, wh, f"drawable-{d}/fenix_search_widget.webp")
        job(wordmark_svg("#000000"), 419, 93, "drawable-nodpi/ic_wordmark_text_normal.webp")
        job(wordmark_svg("#FFFFFF"), 419, 93, "drawable-nodpi/ic_wordmark_text_private.webp")
        job(b_svg(155), 155, 155, "drawable-nodpi/ic_wordmark_logo.webp")

        jobs_file = os.path.join(t, "jobs.json")
        with open(jobs_file, "w") as f:
            json.dump(jobs, f)
        subprocess.run(["node", RENDER, jobs_file], check=True)

        for png, dest in outputs:
            out = os.path.join(RES, dest)
            os.makedirs(os.path.dirname(out), exist_ok=True)
            Image.open(png).convert("RGBA").save(out, "WEBP", lossless=True)

    def write(rel, text):
        out = os.path.join(RES, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, "w", encoding="utf-8") as f:
            f.write(text)

    write("drawable/ic_launcher_foreground.xml", vector_b(YELLOW, 1.5))
    write("drawable/ic_launcher_monochrome.xml", vector_b("#FFFFFFFF", 1.5))
    write("values/colors.xml", f'''<?xml version="1.0" encoding="utf-8"?>
<!-- Cybrsoft (tools/android/build-assets.py). Generated; do not edit. -->
<resources>
    <color name="ic_launcher_background">{ORANGE}</color>
</resources>
''')
    print(f"wrote {len(outputs)} images + 3 XML files under {os.path.relpath(RES, ROOT)}")


if __name__ == "__main__":
    main()
