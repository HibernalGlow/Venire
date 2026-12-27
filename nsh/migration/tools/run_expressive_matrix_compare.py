#!/usr/bin/env python3
"""
Batch 4-panel parity comparator for Material 3 Expressive (`calm_m3e`) theme
baselines across migrated Ptilo/Venire NSH components.

Compares `migration/screenshots/flutter_latest/*` against
`migration/screenshots/nsh_latest/*` and writes 4-panel composites to
`migration/screenshots/compare/*_compare.png`.
Skips any pair whose Flutter or NSH PNG has not been rendered yet, reporting
exact missing files so the run stays idempotent.
"""

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from compare_parity import make_comparison

ROOT = "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots"
os.makedirs(f"{ROOT}/compare", exist_ok=True)

EXPRESSIVE_PAIRS = [
    ("venire_sidebar_expressive_dark.png", "Sidebar Expanded Expressive Dark (220x800)"),
    ("venire_sidebar_expressive_light.png", "Sidebar Expanded Expressive Light (220x800)"),
    ("venire_sidebar_collapsed_expressive_dark.png", "Sidebar Collapsed Expressive Dark (64x800)"),
    ("venire_sidebar_collapsed_expressive_light.png", "Sidebar Collapsed Expressive Light (64x800)"),
    ("ptilo_topbar_expressive_dark.png", "PtiloTopBar Expressive Dark (960x220)"),
    ("ptilo_topbar_expressive_light.png", "PtiloTopBar Expressive Light (960x220)"),
    ("ptilo_search_expressive_dark.png", "PtiloSearchWorkspace Expressive Dark (960x200)"),
    ("ptilo_search_expressive_light.png", "PtiloSearchWorkspace Expressive Light (960x200)"),
    ("venire_bubbles_expressive_dark.png", "WorkspaceBubbles Expressive Dark"),
    ("venire_bubbles_expressive_light.png", "WorkspaceBubbles Expressive Light"),
    ("ptilo_detail_expressive_dark.png", "PtiloImageDetailPage Expressive Dark"),
    ("ptilo_detail_expressive_light.png", "PtiloImageDetailPage Expressive Light"),
]

ran = 0
missing = []
for fname, title in EXPRESSIVE_PAIRS:
    fl_path = f"{ROOT}/flutter_latest/{fname}"
    ns_path = f"{ROOT}/nsh_latest/{fname}"
    out_path = f"{ROOT}/compare/{fname.replace('.png', '_compare.png')}"
    if not os.path.exists(fl_path) or not os.path.exists(ns_path):
        missing.append((fname, os.path.exists(fl_path), os.path.exists(ns_path)))
        continue
    make_comparison(fl_path, ns_path, out_path, title)
    ran += 1

print(f"\n[EXPRESSIVE SUMMARY] Compared: {ran}/{len(EXPRESSIVE_PAIRS)}")
if missing:
    print("Pending screenshots:")
    for fname, has_fl, has_ns in missing:
        print(f"  - {fname} (flutter={'ok' if has_fl else 'MISSING'}, nsh={'ok' if has_ns else 'MISSING'})")
