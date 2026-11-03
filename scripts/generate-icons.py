#!/usr/bin/env python3
"""Regenerate the PWA / favicon icon set from the hedgehog source artwork.

Usage: python3 scripts/generate-icons.py  (needs Pillow)
Source: assets/brand/hedgehog-source.png (square, full-bleed cream background).

Outputs (public/):
- icons/icon-{48..512}x{..}.png   "any" icons, rounded-square with transparent corners
- icons/maskable-{192,512}x{..}.png  full-bleed cream, art inside the central 80% safe zone
- icons/favicon-16x16.png, icons/favicon-32x32.png, favicon.ico (16/32/48)
- apple-touch-icon.png            180px opaque cream (iOS applies its own mask)
- icons/badge-96x96.png           monochrome white-on-transparent silhouette (only with --badge)
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "assets" / "brand" / "hedgehog-source.png"
PUBLIC = ROOT / "public"
ICONS = PUBLIC / "icons"
ANY_SIZES = [48, 72, 96, 128, 144, 152, 192, 256, 384, 512]
MASKABLE_SIZES = [192, 512]
RADIUS = 0.22


def cream_of(img: Image.Image) -> tuple[int, int, int]:
    px = [img.getpixel(p) for p in [(2, 2), (img.width - 3, 2), (2, img.height - 3), (img.width - 3, img.height - 3)]]
    return tuple(sum(c[i] for c in px) // len(px) for i in range(3))


def rounded_mask(size: int, radius: int, scale: int = 4) -> Image.Image:
    big = Image.new("L", (size * scale, size * scale), 0)
    ImageDraw.Draw(big).rounded_rectangle((0, 0, size * scale - 1, size * scale - 1), radius=radius * scale, fill=255)
    return big.resize((size, size), Image.Resampling.LANCZOS)


def down(img: Image.Image, size: int) -> Image.Image:
    out = img.resize((size, size), Image.Resampling.LANCZOS)
    if size <= 64:
        out = out.filter(ImageFilter.UnsharpMask(radius=0.6, percent=60, threshold=1))
    return out


def save(img: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG", optimize=True)


def main() -> None:
    src = Image.open(SOURCE).convert("RGB")
    s = min(src.size)
    src = src.crop(((src.width - s) // 2, (src.height - s) // 2, (src.width + s) // 2, (src.height + s) // 2))
    if s < 1024:
        src = src.resize((1024, 1024), Image.Resampling.LANCZOS)
    cream = cream_of(src)
    opaque = src.convert("RGBA")
    rounded = opaque.copy()
    rounded.putalpha(rounded_mask(rounded.width, int(rounded.width * RADIUS)))

    for n in ANY_SIZES:
        save(down(rounded, n), ICONS / f"icon-{n}x{n}.png")
    for n in MASKABLE_SIZES:
        canvas = Image.new("RGBA", (n, n), cream + (255,))
        art = int(n * 0.8)
        canvas.alpha_composite(down(opaque, art), ((n - art) // 2, (n - art) // 2))
        save(canvas, ICONS / f"maskable-{n}x{n}.png")
    for n in (16, 32):
        save(down(rounded, n), ICONS / f"favicon-{n}x{n}.png")
    save(down(opaque, 180).convert("RGB"), PUBLIC / "apple-touch-icon.png")
    # Next.js serves src/app/favicon.ico at /favicon.ico; a public/ copy would conflict.
    app_ico = ROOT / "src" / "app" / "favicon.ico"
    ico = app_ico if app_ico.exists() else PUBLIC / "favicon.ico"
    down(rounded, 256).save(ico, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])
    if "--badge" in sys.argv:
        gray = ImageOps.grayscale(src)
        alpha = gray.point(lambda v: 255 if v < 120 else 0).filter(ImageFilter.MaxFilter(5))
        badge = Image.new("RGBA", src.size, (255, 255, 255, 0))
        badge.putalpha(alpha)
        white = Image.new("RGBA", src.size, (255, 255, 255, 255))
        white.putalpha(alpha)
        save(down(white, 96), ICONS / "badge-96x96.png")
    print("cream", "#%02x%02x%02x" % cream)


if __name__ == "__main__":
    main()
