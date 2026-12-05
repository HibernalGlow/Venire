#!/usr/bin/env python3
"""Export the Venire app icon (MD3 Expressive · arch + arrivals) to every platform asset.

Source: flutter/apps/unified/branding/venire_icon.svg (full-bleed, 1024²,
split into `layer-bg` / `layer-fg` groups). Regenerate the SVG with
gen_venire_icon_svg.py if you tweak geometry or palette.

Requires: rsvg-convert, magick (ImageMagick 7).
Usage:   python3 tools/branding/export_venire_icon.py
"""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APP = ROOT / "flutter/apps/unified"
# NOTE: unified/asset is a symlink to rossi_standalone/asset — never write there.
SRC = APP / "branding/venire_icon.svg"

MACOS_SET = APP / "macos/Runner/Assets.xcassets/AppIcon.appiconset"
ANDROID_RES = APP / "android/app/src/main/res"
ANDROID_LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ANDROID_ADAPTIVE = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}


def split_layers(svg: str) -> tuple[str, str, str]:
    head_end = svg.index('<g id="layer-bg">')
    fg_start = svg.index('<g id="layer-fg">')
    tail = svg.rindex("</svg>")
    return svg[:head_end], svg[head_end:fg_start], svg[fg_start:tail]


def tile(head: str, body: str, inset: int, radius: int, shadow: bool) -> str:
    """Full design clipped into a rounded tile with optional macOS drop shadow."""
    size = 1024 - 2 * inset
    scale = size / 1024
    extra = f"""
  <defs>
    <clipPath id="tile"><rect x="{inset}" y="{inset}" width="{size}" height="{size}" rx="{radius}"/></clipPath>
    <filter id="tile-shadow" filterUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">
      <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity="0.35"/>
    </filter>
  </defs>
"""
    shadow_rect = (
        f'<rect x="{inset}" y="{inset}" width="{size}" height="{size}" rx="{radius}" '
        f'fill="#060908" filter="url(#tile-shadow)"/>'
        if shadow
        else ""
    )
    return (
        head
        + extra
        + shadow_rect
        + f'<g clip-path="url(#tile)"><g transform="translate({inset} {inset}) scale({scale})">'
        + body
        + "</g></g>"
        + f'<rect x="{inset + 1}" y="{inset + 1}" width="{size - 2}" height="{size - 2}" rx="{radius - 1}" '
        'fill="none" stroke="#DDF3E7" stroke-opacity="0.14" stroke-width="2"/>'
        + "</svg>"
    )


def render(svg: str, out: Path, px: int, tmp: Path) -> None:
    src = tmp / f"{out.stem}_{px}.svg"
    src.write_text(svg, encoding="utf-8")
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(["rsvg-convert", "-w", str(px), "-h", str(px), str(src), "-o", str(out)], check=True)


def main() -> None:
    svg = SRC.read_text(encoding="utf-8")
    head, bg, fg = split_layers(svg)
    full = bg + fg

    macos = tile(head, full, inset=100, radius=185, shadow=True)
    legacy = tile(head, full, inset=40, radius=190, shadow=False)
    adaptive_bg = head + bg + "</svg>"
    # Keep the 12-sided backdrop cookie (r≈385) inside the 66dp safe circle (r≈313).
    adaptive_fg = head + '<g transform="translate(512 512) scale(0.8) translate(-512 -512)">' + fg + "</g></svg>"

    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        for px in (16, 32, 64, 128, 256, 512, 1024):
            render(macos, MACOS_SET / f"app_icon_{px}.png", px, tmp)
        for density, px in ANDROID_LEGACY.items():
            render(legacy, ANDROID_RES / f"mipmap-{density}/ic_launcher.png", px, tmp)
        for density, px in ANDROID_ADAPTIVE.items():
            render(adaptive_bg, ANDROID_RES / f"mipmap-{density}/ic_launcher_background.png", px, tmp)
            render(adaptive_fg, ANDROID_RES / f"mipmap-{density}/ic_launcher_foreground.png", px, tmp)

        render(macos, APP / "branding/venire_icon_macos_1024.png", 1024, tmp)

    anydpi = ANDROID_RES / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    (anydpi / "ic_launcher.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@mipmap/ic_launcher_background" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n'
        "</adaptive-icon>\n",
        encoding="utf-8",
    )
    print("Venire icon exported.")


if __name__ == "__main__":
    main()
