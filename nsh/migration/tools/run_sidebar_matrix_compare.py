#!/usr/bin/env python3
"""Batch 4-panel parity + 5-frame motion filmstrip comparator for VenireSidebar."""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from compare_parity import make_comparison

ROOT = "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots"
os.makedirs(f"{ROOT}/compare", exist_ok=True)

PAIRS = [
    ("venire_sidebar_energy_dark.png", "Expanded Bare Dark (220x800)"),
    ("venire_sidebar_energy_light.png", "Expanded Bare Light (220x800)"),
    ("venire_sidebar_shapes_dark.png", "Expanded Shapes+Overlap Dark (220x800)"),
    ("venire_sidebar_shapes_light.png", "Expanded Shapes+Overlap Light (220x800)"),
    ("venire_sidebar_collapsed_bare_dark.png", "Collapsed Bare Dark (64x800)"),
    ("venire_sidebar_collapsed_bare_light.png", "Collapsed Bare Light (64x800)"),
    ("venire_sidebar_collapsed_shapes_dark.png", "Collapsed Shapes+Overlap Dark (64x800)"),
    ("venire_sidebar_collapsed_shapes_light.png", "Collapsed Shapes+Overlap Light (64x800)"),
    ("venire_sidebar_expressive_dark.png", "Expanded Expressive Dark (220x800)"),
    ("venire_sidebar_expressive_light.png", "Expanded Expressive Light (220x800)"),
    ("venire_sidebar_collapsed_expressive_dark.png", "Collapsed Expressive Dark (64x800)"),
    ("venire_sidebar_collapsed_expressive_light.png", "Collapsed Expressive Light (64x800)"),
]

for fname, title in PAIRS:
    fl_path = f"{ROOT}/flutter_latest/{fname}"
    ns_path = f"{ROOT}/nsh_latest/{fname}"
    if not os.path.exists(fl_path) or not os.path.exists(ns_path):
        print(f"[SKIP] {title} (flutter={os.path.exists(fl_path)}, nsh={os.path.exists(ns_path)})")
        continue
    out = f"{ROOT}/compare/{fname.replace('.png', '_compare.png')}"
    make_comparison(fl_path, ns_path, out, title)

TIMES = ["t000", "t060", "t120", "t200", "t300"]
tw, th = 220, 800
pad, header = 12, 34
W = pad + len(TIMES) * (tw + pad)
H = header + 3 * (th + header) + pad
canvas = Image.new("RGB", (W, H), (14, 16, 20))
draw = ImageDraw.Draw(canvas)
row_labels = [
    "Row 1: Flutter Latest (300ms VenireSpringCurve)",
    "Row 2: NSH 0.11 (venireStandardSpatialCurve)",
    "Row 3: 4x Amplified Diff Heatmap",
]

matches = []
for col, t in enumerate(TIMES):
    fl = Image.open(f"{ROOT}/flutter_latest/motion/sidebar_{t}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
    ns = Image.open(f"{ROOT}/nsh_latest/motion/sidebar_{t}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
    fa = np.asarray(fl, dtype=np.int16)
    na = np.asarray(ns, dtype=np.int16)
    diff = np.abs(fa - na)
    m12 = float((diff.max(axis=2) <= 12).mean() * 100.0)
    matches.append((t, m12))

    mag = np.clip(diff.max(axis=2) * 4, 0, 255).astype(np.uint8)
    heat = np.zeros((th, tw, 3), dtype=np.uint8)
    heat[:, :, 0] = mag
    heat[:, :, 2] = (mag * 0.55).astype(np.uint8)
    heat_img = Image.fromarray(heat)

    x = pad + col * (tw + pad)
    for r, img in enumerate([fl, ns, heat_img]):
        y = header + r * (th + header)
        canvas.paste(img, (x, y))
        if col == 0:
            draw.text((pad, y - 22), row_labels[r], fill=(220, 224, 232))
    draw.text((x + 6, 8), f"{t} | <=12px: {m12:.1f}%", fill=(138, 180, 248))

filmstrip_out = f"{ROOT}/compare/venire_sidebar_motion_filmstrip.png"
canvas.save(filmstrip_out)
avg_m = sum(m for _, m in matches) / len(matches)
print(f"[MOTION] Avg Match(<=12px)={avg_m:.1f}% | " + ", ".join(f"{t}={m:.1f}%" for t, m in matches) + f" -> {filmstrip_out}")
