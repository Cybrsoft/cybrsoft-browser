#!/usr/bin/env python3
"""Generate every Cybrsoft Browser icon from the official logo letterforms.

Design (chosen by the owner, 2026-11-28): option "B" — the logo's distinctive
3-shaped B, yellow #F0CD72 on an orange #EE5A2F rounded square. Private
browsing uses the same mark on purple.

Outputs (committed, so the Windows build needs no image tooling):
  branding/cybrsoft/assets/...        -> overlaid on browser/branding/cybrsoft
  branding/cybrsoft/theme-overrides/  -> overlaid on the engine tree (fox art)

Needs: python3 + Pillow, node + playwright (Chromium). Run from repo root:
  python3 tools/branding/build-icons.py
"""
import json, os, subprocess, sys, tempfile
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ASSETS = os.path.join(ROOT, "branding/cybrsoft/assets")
THEME = os.path.join(ROOT, "branding/cybrsoft/theme-overrides")
ORANGE, YELLOW, PURPLE, DARK = "#EE5A2F", "#F0CD72", "#6B2FD6", "#1B1210"

# The "B" (drawn like a 3) from the logo, in the logo's 216x48 grid.
B = ("M58.5 12 H72.8 A6.15 6.15 0 0 1 72.8 24.3 H58.5 "
     "M72.8 24.3 A6.25 6.25 0 0 1 72.8 36.8 H58.5")
B_CX, B_CY = 69.2, 24.4          # visual centre of the glyph

def glyph(cx, cy, scale, stroke, colour):
    return (f'<g transform="translate({cx} {cy}) scale({scale}) translate({-B_CX} {-B_CY})">'
            f'<path d="{B}" fill="none" stroke="{colour}" stroke-width="{stroke}" stroke-linecap="butt"/></g>')

def tile(bg, size=64, radius=14, fg=YELLOW, stroke=3.4, scale=1.45):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">'
            f'<rect width="{size}" height="{size}" rx="{radius}" fill="{bg}"/>'
            + glyph(size/2, size/2, scale*size/64, stroke, fg) + '</svg>')

ICON = tile(ORANGE)
ICON_PRIVATE = tile(PURPLE)
# Small sizes: a touch heavier so the strokes survive 16-24 px.
ICON_SMALL = tile(ORANGE, stroke=4.2, scale=1.5)
ICON_PRIVATE_SMALL = tile(PURPLE, stroke=4.2, scale=1.5)
GLYPH_ONLY = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
              + glyph(32, 30, 1.25, 3.0, YELLOW) + '</svg>')   # Start tile (bg from manifest)

def document_icon():
    # White page with folded corner + the app tile in the middle.
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
            '<path d="M12 3 H40 L54 17 V61 H12 Z" fill="#fff" stroke="#9a9aa0" stroke-width="1.5"/>'
            '<path d="M40 3 V17 H54" fill="#e6e6ea" stroke="#9a9aa0" stroke-width="1.5"/>'
            f'<g transform="translate(19 26) scale(0.42)">{ICON[ICON.index(">")+1:-6]}</g></svg>')

def about_panel(w=300, h=236):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="{DARK}"/>'
            f'<g transform="translate({w/2-56} {h/2-56}) scale(1.75)">{ICON[ICON.index(">")+1:-6]}</g></svg>')

def wiz_watermark(w=164, h=314):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="{ORANGE}"/>'
            + glyph(w/2, h/2, 3.4, 3.2, YELLOW) + '</svg>')

def wiz_header(rtl, w=150, h=57):
    x = 12 if rtl else w - 12 - 40
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">'
            f'<rect width="{w}" height="{h}" fill="#fff"/>'
            f'<g transform="translate({x} 8.5) scale({40/64})">{ICON[ICON.index(">")+1:-6]}</g></svg>')

# Theme art that shows Mozilla's fox (trademark) -> Cybrsoft mark.
def mono(viewbox, cx, cy, scale, stroke):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{viewbox}" fill="context-fill">'
            + glyph(cx, cy, scale, stroke, "context-fill") + '</svg>')
WINDOW = ('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="14" viewBox="0 0 16 14" '
          'fill="context-fill" fill-opacity="context-fill-opacity">'
          '<path fill-rule="evenodd" d="M3 0h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V3a3 3 0 0 1 3-3Zm-1.5 4.5V11c0 .8.7 1.5 1.5 1.5h10c.8 0 1.5-.7 1.5-1.5V4.5Z"/>'
          + glyph(8, 8.6, 0.27, 3.6, "context-fill") + '</svg>')

def sized(svg, w, h):
    return svg.replace('<svg ', f'<svg width="{w}" height="{h}" ', 1)

def main():
    tmp = tempfile.mkdtemp(prefix="cbicons-")
    jobs, pngs = [], {}
    def want(name, svg, w, h=None):
        h = h or w
        path = os.path.join(tmp, f"{name}.svg"); open(path, "w").write(svg)
        out = os.path.join(tmp, f"{name}.png")
        jobs.append({"svg": path, "png": out, "w": w, "h": h}); pngs[name] = out

    for s in (16, 22, 24, 32, 48, 64, 128, 192, 256, 384):
        want(f"icon{s}", ICON_SMALL if s <= 24 else ICON, s)
        want(f"priv{s}", ICON_PRIVATE_SMALL if s <= 24 else ICON_PRIVATE, s)
    for s in (16, 32, 48, 256):
        want(f"doc{s}", document_icon(), s)
    want("ve150", GLYPH_ONLY, 300); want("ve70", GLYPH_ONLY, 142)
    want("about", about_panel(), 300, 236)
    want("wizWatermark", wiz_watermark(), 164, 314)
    want("wizHeader", wiz_header(False), 150, 57)
    want("wizHeaderRTL", wiz_header(True), 150, 57)
    jf = os.path.join(tmp, "jobs.json"); json.dump(jobs, open(jf, "w"))
    subprocess.run(["node", os.path.join(os.path.dirname(__file__), "render.cjs"), jf], check=True)

    def out(rel): p = os.path.join(ASSETS, rel); os.makedirs(os.path.dirname(p), exist_ok=True); return p
    img = lambda n: Image.open(pngs[n]).convert("RGBA")
    for s in (16, 22, 24, 32, 48, 64, 128, 256):
        img(f"icon{s}").save(out(f"default{s}.png"))
    def ico(path, prefix, sizes):
        big = img(f"{prefix}{max(sizes)}")
        big.save(out(path), format="ICO", sizes=[(s, s) for s in sizes],
                 append_images=[img(f"{prefix}{s}") for s in sizes if s != max(sizes)])
    ico("firefox.ico", "icon", (16, 32, 48, 256))
    ico("firefox64.ico", "icon", (16, 32, 48, 64))
    ico("pbmode.ico", "priv", (16, 32, 48, 256))
    ico("document.ico", "doc", (16, 32, 48, 256))
    img("ve150").save(out("VisualElements_150.png")); img("ve70").save(out("VisualElements_70.png"))
    img("ve150").save(out("PrivateBrowsing_150.png")); img("ve70").save(out("PrivateBrowsing_70.png"))
    img("icon192").save(out("content/about-logo.png")); img("icon384").save(out("content/about-logo@2x.png"))
    img("priv192").save(out("content/about-logo-private.png")); img("priv384").save(out("content/about-logo-private@2x.png"))
    open(out("content/about-logo.svg"), "w").write(ICON + "\n")
    img("about").convert("RGB").save(out("content/about.png"))
    for n in ("wizWatermark", "wizHeader", "wizHeaderRTL"):
        img(n).convert("RGB").save(out(f"{n}.bmp"))   # 24-bit BMP, as NSIS expects

    def theme(rel, svg):
        p = os.path.join(THEME, rel); os.makedirs(os.path.dirname(p), exist_ok=True)
        open(p, "w").write("<!-- Cybrsoft: replaces Mozilla fox artwork (trademark). Generated by tools/branding/build-icons.py -->\n" + svg + "\n")
    theme("browser/themes/shared/sidebar/firefox.svg",
          sized(mono("0 0 26 26", 13, 13, 0.78, 3.2), 26, 26))
    theme("browser/themes/shared/icons/window-firefox.svg", WINDOW)
    theme("browser/themes/shared/sidebar/foxy.svg",
          '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="64" viewBox="0 0 52 64">'
          f'<g transform="translate(0 6) scale(0.8125)">{ICON[ICON.index(">")+1:-6]}</g></svg>')
    theme("browser/themes/shared/preferences/fox-ai.svg",
          '<svg xmlns="http://www.w3.org/2000/svg" width="62" height="63" viewBox="0 0 62 63">'
          f'<g transform="translate(0 0.5) scale(0.96875)">{ICON[ICON.index(">")+1:-6]}</g></svg>')
    theme("browser/themes/shared/privatebrowsing/pbm-logo.svg",
          '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">'
          f'<g transform="scale(0.75)">{ICON_PRIVATE[ICON_PRIVATE.index(">")+1:-6]}</g></svg>')
    print("icons written to", ASSETS, "and", THEME)

if __name__ == "__main__":
    sys.exit(main())
