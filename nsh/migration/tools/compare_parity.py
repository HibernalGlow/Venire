#!/usr/bin/env python3
"""
Side-by-side + 50/50 Alpha Overlay + 4x Amplified Diff comparator
for Flutter Latest vs. NSH 0.11 component screenshots.
"""

import os
import sys
from PIL import Image, ImageChops, ImageDraw


def make_comparison(flutter_path: str, nsh_path: str, out_path: str, title: str):
    fl = Image.open(flutter_path).convert("RGBA")
    ns = Image.open(nsh_path).convert("RGBA")

    # Normalize to identical canvas size (use Flutter baseline dimensions)
    w, h = fl.size
    if ns.size != (w, h):
        ns = ns.resize((w, h), Image.Resampling.LANCZOS)

    # 1. 50/50 Alpha Overlay (shows exact pixel alignment & offset)
    overlay = Image.blend(fl, ns, 0.5)

    # 2. 4x Amplified Diff Heatmap
    diff_raw = ImageChops.difference(fl.convert("RGB"), ns.convert("RGB"))
    diff_px = diff_raw.load()
    fl_px = fl.convert("RGB").load()
    ns_px = ns.convert("RGB").load()

    total_abs = 0
    total_channels = w * h * 3
    close_pixels = 0
    heat = Image.new("RGB", (w, h))
    heat_px = heat.load()

    for y in range(h):
        for x in range(w):
            dr, dg, db = diff_px[x, y]
            total_abs += dr + dg + db
            dmax = max(dr, dg, db)
            if dmax <= 12:
                close_pixels += 1
            # Map diff intensity to bright magenta/red over dark grayscale
            amp = min(255, dmax * 4)
            heat_px[x, y] = (amp, int(amp * 0.2), int(amp * 0.6))

    mae = total_abs / total_channels
    match_pct = (close_pixels / (w * h)) * 100.0

    # Composite 4 panels horizontally with header bar
    gap = 12
    header_h = 44
    pad = 12
    canvas_w = pad * 2 + w * 4 + gap * 3
    canvas_h = header_h + h + pad
    out = Image.new("RGB", (canvas_w, canvas_h), (18, 20, 26))
    draw = ImageDraw.Draw(out)

    labels = [
        f"1. Flutter Latest ({w}x{h})",
        f"2. NSH 0.11 ({w}x{h})",
        "3. 50/50 Overlay (Alignment)",
        f"4. 4x Diff (MAE {mae:.2f} | <=12px {match_pct:.1f}%)",
    ]
    panels = [fl.convert("RGB"), ns.convert("RGB"), overlay.convert("RGB"), heat]

    draw.text((pad, 6), title, fill=(235, 240, 250))
    for i, (panel, lbl) in enumerate(zip(panels, labels)):
        x0 = pad + i * (w + gap)
        draw.text((x0, 24), lbl, fill=(165, 175, 195))
        out.paste(panel, (x0, header_h))

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    out.save(out_path)
    print(f"[COMPARE] {title}: MAE={mae:.2f}, Match(<=12)={match_pct:.1f}% -> {out_path}")


if __name__ == "__main__":
    make_comparison(sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4])
