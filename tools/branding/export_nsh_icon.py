#!/usr/bin/env python3
"""Export the NSH (Venire inverted · MD3 Expressive) app icon to macOS (.icns) and Android (mipmap).

Source: nsh/branding/nsh_icon.svg (full-bleed, 1024², split into `layer-bg` / `layer-fg` groups).
Regenerate the SVG with gen_nsh_icon_svg.py if you tweak geometry or palette.

Outputs:
  - nsh/branding/nsh_icon_macos_1024.png
  - nsh/branding/macos/nsh_icon.icns (+ AppIcon.iconset)
  - nsh/branding/android/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher*.png
  - nsh/branding/android/res/mipmap-anydpi-v26/ic_launcher.xml

Requires: rsvg-convert, iconutil (macOS built-in).
Usage:    python3 tools/branding/export_nsh_icon.py
"""

from __future__ import annotations

import shutil
import struct
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BRANDING = ROOT / "nsh/branding"
SRC = BRANDING / "nsh_icon.svg"

MACOS_DIR = BRANDING / "macos"
ICONSET_DIR = MACOS_DIR / "AppIcon.iconset"
ICNS_OUT = MACOS_DIR / "nsh_icon.icns"

ANDROID_RES = BRANDING / "android/res"
ANDROID_LEGACY = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
ANDROID_ADAPTIVE = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}

ICONSET_SIZES = [
    ("icon_16x16.png", 16),
    ("icon_16x16@2x.png", 32),
    ("icon_32x32.png", 32),
    ("icon_32x32@2x.png", 64),
    ("icon_128x128.png", 128),
    ("icon_128x128@2x.png", 256),
    ("icon_256x256.png", 256),
    ("icon_256x256@2x.png", 512),
    ("icon_512x512.png", 512),
    ("icon_512x512@2x.png", 1024),
]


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
      <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity="0.38"/>
    </filter>
  </defs>
"""
    shadow_rect = (
        f'<rect x="{inset}" y="{inset}" width="{size}" height="{size}" rx="{radius}" '
        f'fill="#0B060E" filter="url(#tile-shadow)"/>'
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
        'fill="none" stroke="#F6D8EB" stroke-opacity="0.22" stroke-width="2"/>'
        + "</svg>"
    )


def render(rsvg_bin: str, svg: str, out: Path, px: int, tmp: Path) -> None:
    src = tmp / f"{out.stem}_{px}.svg"
    src.write_text(svg, encoding="utf-8")
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run([rsvg_bin, "-w", str(px), "-h", str(px), str(src), "-o", str(out)], check=True)


def write_icns_from_iconset(iconset_dir: Path, out_path: Path) -> None:
    """Pack Apple .icns container directly from PNG iconset entries (modern icp*/ic0*/ic1* chunks)."""
    chunk_map = [
        (b"icp4", "icon_16x16.png"),
        (b"ic11", "icon_16x16@2x.png"),
        (b"icp5", "icon_32x32.png"),
        (b"ic12", "icon_32x32@2x.png"),
        (b"ic07", "icon_128x128.png"),
        (b"ic13", "icon_128x128@2x.png"),
        (b"ic08", "icon_256x256.png"),
        (b"ic14", "icon_256x256@2x.png"),
        (b"ic09", "icon_512x512.png"),
        (b"ic10", "icon_512x512@2x.png"),
    ]
    body = bytearray()
    for ostype, filename in chunk_map:
        data = (iconset_dir / filename).read_bytes()
        body += ostype + struct.pack(">I", 8 + len(data)) + data
    out_path.write_bytes(b"icns" + struct.pack(">I", 8 + len(body)) + bytes(body))


def main() -> None:
    rsvg_bin = shutil.which("rsvg-convert") or "/opt/homebrew/bin/rsvg-convert"
    if not Path(rsvg_bin).is_file():
        raise FileNotFoundError("rsvg-convert not found (install via `brew install librsvg`).")

    iconutil_bin = shutil.which("iconutil") or "/usr/bin/iconutil"

    svg = SRC.read_text(encoding="utf-8")
    head, bg, fg = split_layers(svg)
    full = bg + fg

    macos = tile(head, full, inset=100, radius=185, shadow=True)
    legacy = tile(head, full, inset=40, radius=190, shadow=False)
    adaptive_bg = head + bg + "</svg>"
    # Keep the 12-sided backdrop cookie (r≈385) inside the 66dp safe circle (r≈313).
    adaptive_fg = head + '<g transform="translate(512 512) scale(0.8) translate(-512 -512)">' + fg + "</g></svg>"

    if ICONSET_DIR.exists():
        shutil.rmtree(ICONSET_DIR)
    ICONSET_DIR.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as t:
        tmp = Path(t)
        # macOS 1024px preview + iconset -> .icns
        render(rsvg_bin, macos, BRANDING / "nsh_icon_macos_1024.png", 1024, tmp)
        for filename, px in ICONSET_SIZES:
            render(rsvg_bin, macos, ICONSET_DIR / filename, px, tmp)
        built = False
        if Path(iconutil_bin).is_file():
            res = subprocess.run(
                [iconutil_bin, "-c", "icns", str(ICONSET_DIR), "-o", str(ICNS_OUT)],
                capture_output=True,
            )
            built = res.returncode == 0 and ICNS_OUT.is_file()
        if not built:
            write_icns_from_iconset(ICONSET_DIR, ICNS_OUT)

        # Android legacy & adaptive mipmaps
        for density, px in ANDROID_LEGACY.items():
            render(rsvg_bin, legacy, ANDROID_RES / f"mipmap-{density}/ic_launcher.png", px, tmp)
        for density, px in ANDROID_ADAPTIVE.items():
            render(rsvg_bin, adaptive_bg, ANDROID_RES / f"mipmap-{density}/ic_launcher_background.png", px, tmp)
            render(rsvg_bin, adaptive_fg, ANDROID_RES / f"mipmap-{density}/ic_launcher_foreground.png", px, tmp)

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
    print(f"NSH icon exported: {ICNS_OUT} and {ANDROID_RES}")


if __name__ == "__main__":
    main()
