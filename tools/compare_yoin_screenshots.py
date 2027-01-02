#!/usr/bin/env python3
"""Side-by-side comparison builder for Yoin NSH screenshots vs ref/Yoin PC captures."""

from __future__ import annotations

import pathlib
import sys
from typing import Tuple

try:
    from PIL import Image, ImageDraw
except ImportError as exc:
    sys.stderr.write(f"Pillow is required to run compare_yoin_screenshots.py: {exc}\n")
    sys.exit(2)

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "nsh/migration/screenshots/yoin_theme"

PAIRS: Tuple[Tuple[str, pathlib.Path, pathlib.Path], ...] = (
    (
        "dark",
        REPO_ROOT / "ref/Yoin/screenshots/pc/home-all-dark.png",
        OUT_DIR / "yoin_desktop_dark.png",
    ),
    (
        "light",
        REPO_ROOT / "ref/Yoin/screenshots/pc/home-all-light.png",
        OUT_DIR / "yoin_desktop_light.png",
    ),
)


def avg_rgb(img: Image.Image, box: Tuple[float, float, float, float]) -> Tuple[int, int, int]:
    w, h = img.size
    crop = img.convert("RGB").crop((int(w * box[0]), int(h * box[1]), int(w * box[2]), int(h * box[3])))
    pixels = list(crop.resize((32, 32)).getdata())
    n = max(1, len(pixels))
    return (
        round(sum(p[0] for p in pixels) / n),
        round(sum(p[1] for p in pixels) / n),
        round(sum(p[2] for p in pixels) / n),
    )


def rgb_hex(rgb: Tuple[int, int, int]) -> str:
    return f"#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    built = 0
    for name, ref_path, nsh_path in PAIRS:
        if not ref_path.exists():
            print(f"[SKIP] missing reference: {ref_path}")
            continue
        if not nsh_path.exists():
            print(f"[SKIP] missing NSH capture: {nsh_path}")
            continue
        ref_img = Image.open(ref_path).convert("RGB")
        nsh_img = Image.open(nsh_path).convert("RGB")
        target_h = 800
        ref_resized = ref_img.resize((round(ref_img.width * target_h / ref_img.height), target_h))
        nsh_resized = nsh_img.resize((round(nsh_img.width * target_h / nsh_img.height), target_h))
        canvas = Image.new("RGB", (ref_resized.width + nsh_resized.width + 16, target_h + 36), (18, 18, 22))
        canvas.paste(ref_resized, (0, 36))
        canvas.paste(nsh_resized, (ref_resized.width + 16, 36))
        draw = ImageDraw.Draw(canvas)
        draw.text((12, 10), f"ref/Yoin PC ({name})", fill=(230, 230, 235))
        draw.text((ref_resized.width + 28, 10), f"Venire NSH Yoin ({name})", fill=(230, 230, 235))
        out_path = OUT_DIR / f"compare_yoin_{name}.png"
        canvas.save(out_path)

        ref_top = avg_rgb(ref_img, (0.28, 0.09, 0.72, 0.22))
        nsh_top = avg_rgb(nsh_img, (0.28, 0.09, 0.72, 0.22))
        ref_body = avg_rgb(ref_img, (0.28, 0.55, 0.72, 0.85))
        nsh_body = avg_rgb(nsh_img, (0.28, 0.55, 0.72, 0.85))
        ref_rail = avg_rgb(ref_img, (0.02, 0.25, 0.14, 0.65))
        nsh_rail = avg_rgb(nsh_img, (0.02, 0.25, 0.14, 0.65))
        print(
            f"[OK] {out_path}\n"
            f"  sidebar avg: ref={rgb_hex(ref_rail)}  nsh={rgb_hex(nsh_rail)}\n"
            f"  room top avg: ref={rgb_hex(ref_top)}  nsh={rgb_hex(nsh_top)}\n"
            f"  room body avg: ref={rgb_hex(ref_body)}  nsh={rgb_hex(nsh_body)}"
        )
        built += 1

    if built == 0:
        print("No comparison sheets built (missing NSH captures).")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
