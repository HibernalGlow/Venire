#!/usr/bin/env python3
"""1:1 Side-by-side Gallery comparison: Original Yoin Compose vs reusable NSH VenireThemeGallery."""

from __future__ import annotations

import json
import pathlib
import sys

try:
    from PIL import Image, ImageDraw
except ImportError as exc:
    sys.stderr.write(f"Pillow is required: {exc}\n")
    sys.exit(2)

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
DIR = REPO_ROOT / "nsh/migration/screenshots/yoin_gallery"

KEY_ROLES = [
    "primary",
    "onPrimary",
    "primaryContainer",
    "onPrimaryContainer",
    "secondary",
    "secondaryContainer",
    "onSecondaryContainer",
    "tertiary",
    "tertiaryContainer",
    "error",
    "outlineVariant",
    "surfaceContainerLowest",
    "surfaceContainerLow",
    "surface",
    "surfaceContainer",
    "surfaceContainerHigh",
    "surfaceContainerHighest",
    "surfaceBright",
]


def stitch_pair(left_path: pathlib.Path, right_path: pathlib.Path, out_path: pathlib.Path, left_label: str, right_label: str) -> bool:
    if not left_path.exists() or not right_path.exists():
        print(f"[SKIP] missing pair: {left_path.name} / {right_path.name}")
        return False
    left = Image.open(left_path).convert("RGB")
    right = Image.open(right_path).convert("RGB")
    target_h = 1520
    lw = round(left.width * target_h / left.height)
    rw = round(right.width * target_h / right.height)
    left_r = left.resize((lw, target_h))
    right_r = right.resize((rw, target_h))
    canvas = Image.new("RGB", (lw + rw + 20, target_h + 44), (16, 16, 20))
    canvas.paste(left_r, (0, 44))
    canvas.paste(right_r, (lw + 20, 44))
    draw = ImageDraw.Draw(canvas)
    draw.text((14, 14), left_label, fill=(235, 235, 240))
    draw.text((lw + 34, 14), right_label, fill=(235, 235, 240))
    canvas.save(out_path)
    print(f"[OK] {out_path} ({canvas.width}x{canvas.height})")
    return True


def stitch_three(paths: list[tuple[str, pathlib.Path]], out_path: pathlib.Path) -> bool:
    imgs = []
    for label, p in paths:
        if not p.exists():
            print(f"[SKIP] missing strip image: {p.name}")
            return False
        imgs.append((label, Image.open(p).convert("RGB")))
    target_h = 1080
    resized = [(label, im.resize((round(im.width * target_h / im.height), target_h))) for label, im in imgs]
    total_w = sum(im.width for _, im in resized) + 16 * (len(resized) - 1)
    canvas = Image.new("RGB", (total_w, target_h + 44), (16, 16, 20))
    draw = ImageDraw.Draw(canvas)
    x = 0
    for label, im in resized:
        canvas.paste(im, (x, 44))
        draw.text((x + 12, 14), label, fill=(235, 235, 240))
        x += im.width + 16
    canvas.save(out_path)
    print(f"[OK] {out_path} ({canvas.width}x{canvas.height})")
    return True


def print_roles(name: str) -> None:
    p = DIR / f"orig_yoin_roles_{name}.json"
    if not p.exists():
        return
    data = json.loads(p.read_text())
    print(f"\n=== Original Yoin ExpressiveRoles ({name}) ===")
    for role in KEY_ROLES:
        if role in data:
            print(f"  {role:24s}: {data[role]}")


def main() -> int:
    DIR.mkdir(parents=True, exist_ok=True)
    ok_d = stitch_pair(
        DIR / "orig_yoin_gallery_dark.png",
        DIR / "nsh_yoin_gallery_dark.png",
        DIR / "compare_gallery_yoin_dark.png",
        "Original Yoin Compose Desktop (Dark, #6750A4)",
        "Venire NSH VenireThemeGallery — Yoin (Dark, #6750A4)",
    )
    ok_l = stitch_pair(
        DIR / "orig_yoin_gallery_light.png",
        DIR / "nsh_yoin_gallery_light.png",
        DIR / "compare_gallery_yoin_light.png",
        "Original Yoin Compose Desktop (Light, #6750A4)",
        "Venire NSH VenireThemeGallery — Yoin (Light, #6750A4)",
    )
    ok_3 = stitch_three(
        [
            ("NSH Yoin (yoin_expressive)", DIR / "nsh_yoin_gallery_dark.png"),
            ("NSH M3E (material_3_expressive)", DIR / "nsh_m3e_gallery_dark.png"),
            ("NSH EnergyUI (venire_energy)", DIR / "nsh_energy_gallery_dark.png"),
        ],
        DIR / "compare_gallery_all_packs_dark.png",
    )
    print_roles("dark")
    print_roles("light")
    return 0 if (ok_d or ok_l or ok_3) else 1


if __name__ == "__main__":
    raise SystemExit(main())
