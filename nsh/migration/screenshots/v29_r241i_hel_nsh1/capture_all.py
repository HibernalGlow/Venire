#!/usr/bin/env python3
"""Deterministic single-state NSH screenshot capture driver for NSH-1."""
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORKBENCH_TARGET = "/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target"
NSH_BIN = "/Users/glow/.nsh/bin/nsh"

STATES = [
    (0, "./nsh/venire_sidebar_energy_dark.png", 220, 800),
    (1, "./nsh/venire_sidebar_energy_light.png", 220, 800),
    (2, "./nsh/venire_sidebar_shapes_dark.png", 220, 800),
    (3, "./nsh/venire_sidebar_shapes_light.png", 220, 800),
    (4, "./nsh/motion/sidebar_t000.png", 220, 800),
    (5, "./nsh/motion/sidebar_t060.png", 220, 800),
    (6, "./nsh/motion/sidebar_t120.png", 220, 800),
    (7, "./nsh/motion/sidebar_t200.png", 220, 800),
    (8, "./nsh/motion/sidebar_t300.png", 220, 800),
    (9, "./nsh/venire_sidebar_collapsed_bare_dark.png", 64, 800),
    (10, "./nsh/venire_sidebar_collapsed_bare_light.png", 64, 800),
    (11, "./nsh/venire_sidebar_collapsed_shapes_dark.png", 64, 800),
    (12, "./nsh/venire_sidebar_collapsed_shapes_light.png", 64, 800),
    (13, "./nsh/venire_sidebar_expressive_dark.png", 220, 800),
    (14, "./nsh/venire_sidebar_expressive_light.png", 220, 800),
    (15, "./nsh/venire_sidebar_collapsed_expressive_dark.png", 64, 800),
    (16, "./nsh/venire_sidebar_collapsed_expressive_light.png", 64, 800),
]

(ROOT / "nsh" / "motion").mkdir(parents=True, exist_ok=True)
(ROOT / "compare").mkdir(parents=True, exist_ok=True)

env = os.environ.copy()
env["CARGO_TARGET_DIR"] = WORKBENCH_TARGET

failures = []
for idx, out_png, w, h in STATES:
    (ROOT / "state_config.ts").write_text(
        f'export const INITIAL_STATE_IDX = {idx};\n'
        f'export const OUTPUT_PNG = "{out_png}";\n'
        f'export const VIEW_WIDTH = {w};\n'
        f'export const VIEW_HEIGHT = {h};\n'
    )
    proc = subprocess.run(
        [NSH_BIN, "test", "--target", "macos", "--offline", "capture_one.test.tsx"],
        cwd=str(ROOT),
        env=env,
        capture_output=True,
        text=True,
    )
    ok = proc.returncode == 0 and (ROOT / out_png).exists()
    print(f"[{idx:02d}] {'OK' if ok else 'FAIL'} rc={proc.returncode} {w}x{h} -> {out_png}")
    if not ok:
        failures.append((idx, out_png, proc.returncode, proc.stderr[-300:]))

print(f"DONE: {len(STATES) - len(failures)}/{len(STATES)} captured")
if failures:
    for f in failures:
        print("FAIL DETAIL:", f)
    sys.exit(1)
