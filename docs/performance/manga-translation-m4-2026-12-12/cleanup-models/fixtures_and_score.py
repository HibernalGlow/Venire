#!/usr/bin/env python3
"""Deterministic 512 px restoration fixtures and masked ground-truth metrics."""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image

FIXTURES = ("white", "black", "gradient", "screentone", "crossline", "hidden_line")
SIDE = 512


def fixtures(root, shift):
    root.mkdir(parents=True, exist_ok=True)
    y, x = np.indices((SIDE, SIDE))
    backgrounds = (
        np.full_like(x, 246),
        np.full_like(x, 16),
        218 + x // 12 - y // 24,
        247 - 96 * (((x % 8 - 4) ** 2 + (y % 8 - 4) ** 2) < 8),
        np.where(np.abs(2 * y - x - 230) < 3, 29, 240),
        np.where((x >= 232) & (x < 265) & (np.abs(y - 253) <= 1), 40, 240),
    )
    for key, bg in zip(FIXTURES, backgrounds, strict=True):
        glyph = np.zeros_like(x, dtype=bool)
        for col in range(5):
            dx, dy = x - (173 + col * 34 + shift), y - (232 + shift // 2)
            box = (dx >= 0) & (dx < 23) & (dy >= 0) & (dy < 39)
            glyph |= box & ((dx < 3) | ((dx > 15) & (dy > 13))
                            | ((dy >= 15) & (dy < 19)) | ((dx == dy) & (dx < 10)))
        mask = glyph.copy()
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                mask |= np.roll(glyph, (dy, dx), axis=(0, 1))
        clean = np.repeat(bg.clip(0, 255).astype(np.uint8)[None, :, :], 3, axis=0)
        dirty = clean.copy()
        dirty[:, glyph] = 244 if key == "black" else 8
        clean.tofile(root / f"{key}-clean.bin")
        dirty.tofile(root / f"{key}-image.bin")
        (mask.astype(np.uint8) * 255).tofile(root / f"{key}-mask.bin")


def score(root, out):
    for key in FIXTURES:
        def rgb(path, dtype):
            return np.fromfile(path, dtype=dtype).reshape(3, SIDE, SIDE)
        clean = rgb(root / f"{key}-clean.bin", np.uint8)
        dirty = rgb(root / f"{key}-image.bin", np.uint8)
        mask = np.fromfile(root / f"{key}-mask.bin", dtype=np.uint8).reshape(SIDE, SIDE) != 0
        raw = out / f"{key}.u8"
        if raw.exists():
            pred = rgb(raw, np.uint8)
        else:
            floats = rgb(out / f"{key}.f32", "<f4")
            if not np.all(np.isfinite(floats)):
                raise ValueError(f"{out.name} {key}: nonfinite output")
            pred = np.floor(floats.clip(0, 1) * 255 + 0.5).astype(np.uint8)
        merged = np.where(mask, pred, dirty)
        diff = np.abs(merged.astype(np.int16) - clean)
        assert not np.any(diff[:, ~mask])
        print(json.dumps({"arm": out.name, "fixture": key, "mask_pixels": int(mask.sum()),
                          "masked_mae": round(float(diff[:, mask].mean()), 4),
                          "raw_outside_changed": int(np.any(pred != dirty, axis=0)[~mask].sum())}))
        Image.fromarray(merged.transpose(1, 2, 0)).save(out / f"{key}.png")


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("fixtures", type=Path)
    p.add_argument("arms", type=Path, nargs="*")
    p.add_argument("--shift", type=int, default=0, choices=range(-100, 100))
    args = p.parse_args()
    if args.arms:
        for arm in args.arms:
            score(args.fixtures, arm)
    else:
        fixtures(args.fixtures, args.shift)
