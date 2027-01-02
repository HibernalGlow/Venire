#!/usr/bin/env python3
"""Stitch 4-page Original Yoin & NSH multi-theme galleries into side-by-side comparisons."""

from __future__ import annotations

import json
import pathlib
from PIL import Image, ImageDraw

DIR = pathlib.Path("/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/yoin_gallery")
PAGES = (1, 2, 3, 4)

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


def stitch_vertical(prefix: str) -> pathlib.Path | None:
    paths = [DIR / f"{prefix}_p{i}.png" for i in PAGES]
    if not all(p.exists() for p in paths):
        missing = [p.name for p in paths if not p.exists()]
        print(f"[SKIP] missing pages for {prefix}: {missing}")
        return None
    target_w = 1280
    resized = []
    for p in paths:
        im = Image.open(p).convert("RGB")
        h = round(im.height * target_w / im.width)
        resized.append(im.resize((target_w, h)))
    gap = 6
    total_h = sum(im.height for im in resized) + gap * (len(resized) - 1)
    out = Image.new("RGB", (target_w, total_h), (18, 18, 24))
    y = 0
    for im in resized:
        out.paste(im, (0, y))
        y += im.height + gap
    out_path = DIR / f"{prefix}_full.png"
    out.save(out_path)
    print(f"[OK] {out_path} ({out.width}x{out.height})")
    return out_path


def stitch_pair(
    left_path: pathlib.Path | None,
    right_path: pathlib.Path | None,
    out_path: pathlib.Path,
    left_label: str,
    right_label: str,
    target_h: int = 2400,
) -> bool:
    if not left_path or not right_path or not left_path.exists() or not right_path.exists():
        print(f"[SKIP] missing pair for {out_path.name}")
        return False
    left = Image.open(left_path).convert("RGB")
    right = Image.open(right_path).convert("RGB")
    lw = round(left.width * target_h / left.height)
    rw = round(right.width * target_h / right.height)
    canvas = Image.new("RGB", (lw + rw + 20, target_h + 44), (16, 16, 20))
    canvas.paste(left.resize((lw, target_h)), (0, 44))
    canvas.paste(right.resize((rw, target_h)), (lw + 20, 44))
    draw = ImageDraw.Draw(canvas)
    draw.text((14, 14), left_label, fill=(235, 235, 240))
    draw.text((lw + 34, 14), right_label, fill=(235, 235, 240))
    canvas.save(out_path)
    print(f"[OK] {out_path} ({canvas.width}x{canvas.height})")
    return True


def stitch_three(items: list[tuple[str, pathlib.Path | None]], out_path: pathlib.Path) -> bool:
    loaded = []
    for label, p in items:
        if not p or not p.exists():
            print(f"[SKIP] missing strip image for {label}")
            return False
        loaded.append((label, Image.open(p).convert("RGB")))
    target_h = 2000
    resized = [(label, im.resize((round(im.width * target_h / im.height), target_h))) for label, im in loaded]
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
    print(f"\n=== Original Yoin Color Roles ({name}, seed=#6750A4) ===")
    for role in KEY_ROLES:
        print(f"  {role:24s}: {data.get(role, '-')}")


def main() -> int:
    DIR.mkdir(parents=True, exist_ok=True)
    orig_d = stitch_vertical("orig_yoin_gallery_dark")
    orig_l = stitch_vertical("orig_yoin_gallery_light")
    nsh_yd = stitch_vertical("nsh_yoin_gallery_dark")
    nsh_yl = stitch_vertical("nsh_yoin_gallery_light")
    nsh_md = stitch_vertical("nsh_m3e_gallery_dark")
    nsh_ed = stitch_vertical("nsh_energy_gallery_dark")

    # Per-page 1:1 native-resolution side-by-side comparisons
    for mode, m_label in (("dark", "Dark"), ("light", "Light")):
        for page in PAGES:
            stitch_pair(
                DIR / f"orig_yoin_gallery_{mode}_p{page}.png",
                DIR / f"nsh_yoin_gallery_{mode}_p{page}.png",
                DIR / f"compare_gallery_yoin_{mode}_p{page}.png",
                f"Original Yoin ({m_label}) · Page {page}/4",
                f"NSH VenireThemeGallery Yoin ({m_label}) · Page {page}/4",
                target_h=800,
            )

    ok_d = stitch_pair(
        orig_d,
        nsh_yd,
        DIR / "compare_gallery_yoin_dark.png",
        "Original Yoin Compose Desktop (Dark, #6750A4, 4 Pages)",
        "Venire NSH VenireThemeGallery — Yoin (Dark, #6750A4, 4 Pages)",
    )
    ok_l = stitch_pair(
        orig_l,
        nsh_yl,
        DIR / "compare_gallery_yoin_light.png",
        "Original Yoin Compose Desktop (Light, #6750A4, 4 Pages)",
        "Venire NSH VenireThemeGallery — Yoin (Light, #6750A4, 4 Pages)",
    )
    ok_3 = stitch_three(
        [
            ("NSH Yoin (yoin_expressive)", nsh_yd),
            ("NSH M3E (material_3_expressive)", nsh_md),
            ("NSH EnergyUI (venire_energy)", nsh_ed),
        ],
        DIR / "compare_gallery_all_packs_dark.png",
    )
    print_roles("dark")
    print_roles("light")
    return 0 if (ok_d or ok_l or ok_3) else 1


if __name__ == "__main__":
    raise SystemExit(main())
