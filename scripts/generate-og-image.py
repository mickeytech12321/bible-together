#!/usr/bin/env python3
"""Regenerate public/og-image.jpg (1200x630 share preview) and
public/apple-touch-icon.png (180x180) from the app's existing branding:
the leaf mark from public/pwa-512.svg and the palette from src/styles.css
(--bg #f6f5ef, --accent #315641, --text #26382e, --muted #626f65).

Requires Pillow with libraqm (for Arabic shaping) and Noto fonts:
  NotoSerif-Bold, NotoSans-Regular, NotoNaskhArabic-Regular
Run: python3 scripts/generate-og-image.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(__file__), "..")
FONTS = "/usr/share/fonts/truetype/noto"
BG = (246, 245, 239)        # --bg light
LEAF_BG = (232, 238, 231)   # pwa icon tile #e8eee7
LEAF = (52, 90, 67)         # pwa icon leaf #345a43
TEXT = (38, 56, 46)         # --text light
MUTED = (98, 111, 101)      # --muted light
ACCENT = (49, 86, 65)       # --accent light


def bezier(p0, p1, p2, p3, steps=60):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        mt = 1 - t
        pts.append((
            mt**3 * p0[0] + 3 * mt**2 * t * p1[0] + 3 * mt * t**2 * p2[0] + t**3 * p3[0],
            mt**3 * p0[1] + 3 * mt**2 * t * p1[1] + 3 * mt * t**2 * p2[1] + t**3 * p3[1],
        ))
    return pts


def draw_leaf_mark(size):
    """Leaf tile matching public/pwa-512.svg (viewBox 192), supersampled."""
    ss = 4
    img = Image.new("RGBA", (size * ss, size * ss), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size * ss / 192.0
    d.rounded_rectangle([0, 0, size * ss - 1, size * ss - 1],
                        radius=42 * s, fill=LEAF_BG)
    # SVG path: M96 143 c-42-25-49-67-19-91 16 17 20 34 19 50
    #           7-25 21-40 43-45 8 37-6 69-43 86 Z
    pts = []
    pts += bezier((96, 143), (54, 118), (47, 76), (77, 52))
    pts += bezier((77, 52), (93, 69), (97, 86), (96, 102))
    pts += bezier((96, 102), (103, 77), (117, 62), (139, 57))
    pts += bezier((139, 57), (147, 94), (133, 126), (96, 143))
    d.polygon([(x * s, y * s) for x, y in pts], fill=LEAF)
    # vein: M96 145 c-3-31 2-55 19-78, stroke #e8eee7 width 5
    vein = bezier((96, 145), (93, 114), (98, 90), (115, 67))
    d.line([(x * s, y * s) for x, y in vein], fill=LEAF_BG,
           width=max(1, round(5 * s)), joint="curve")
    return img.resize((size, size), Image.LANCZOS)


def main():
    img = Image.new("RGB", (1200, 630), BG)
    d = ImageDraw.Draw(img)
    # soft accent band along the bottom edge
    d.rectangle([0, 618, 1200, 630], fill=ACCENT)
    mark = draw_leaf_mark(300)
    img.paste(mark, (110, 150), mark)

    title = ImageFont.truetype(f"{FONTS}/NotoSerif-Bold.ttf", 92)
    sub = ImageFont.truetype(f"{FONTS}/NotoSans-Regular.ttf", 44)
    ar = ImageFont.truetype(f"{FONTS}/NotoNaskhArabic-Regular.ttf", 46)
    x = 470
    d.text((x, 168), "Bible Together", font=title, fill=TEXT)
    d.text((x + 4, 292), "Read together. Grow together.", font=sub, fill=ACCENT)
    d.text((x + 4, 362), "معًا في الكتاب المقدس", font=ar, fill=MUTED,
           direction="rtl", language="ar")
    img.save(os.path.join(ROOT, "public/og-image.jpg"), quality=90)

    icon = Image.new("RGB", (180, 180), LEAF_BG)
    tile = draw_leaf_mark(180)
    icon.paste(tile, (0, 0), tile)
    icon.save(os.path.join(ROOT, "public/apple-touch-icon.png"))
    print("wrote public/og-image.jpg and public/apple-touch-icon.png")


if __name__ == "__main__":
    main()
