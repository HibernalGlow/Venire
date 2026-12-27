#!/usr/bin/env python3
"""
Motion Keyframe Filmstrip Visual Regression Comparator for Flutter vs. NSH 0.11.

Reads matched timestamp keyframe PNGs (e.g. t000.png..t300.png) from Flutter and
NSH directories and composites a 3-row filmstrip PNG:
  Row 1: Flutter Latest keyframes
  Row 2: NSH 0.11 keyframes
  Row 3: 4x Amplified Diff Heatmap

Annotates each frame header with timestamp + Match(<=12px)% + MAE and computes
aggregate average/minimum motion parity across the full animation sequence.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import List, Optional, Tuple

from PIL import Image, ImageChops, ImageDraw

TIMESTAMP_RE = re.compile(r"^t(\d+)(?:ms)?$", re.IGNORECASE)
NATURAL_NUM_RE = re.compile(r"(\d+)")

BG_COLOR = (18, 20, 26)
PANEL_BORDER = (46, 51, 64)
TEXT_PRIMARY = (235, 240, 250)
TEXT_SECONDARY = (165, 175, 195)
TEXT_PASS = (110, 231, 183)
TEXT_WARN = (251, 191, 36)
TEXT_FAIL = (251, 113, 133)


@dataclass
class FrameMetrics:
    filename: str
    label: str
    width: int
    height: int
    mae: float
    match_pct: float
    threshold: int


def natural_sort_key(name: str) -> Tuple[int, ...]:
    stem = Path(name).stem
    m = TIMESTAMP_RE.match(stem)
    if m:
        return (0, int(m.group(1)), 0)
    nums = NATURAL_NUM_RE.findall(stem)
    if nums:
        return (1, int(nums[0]), len(stem))
    return (2, 0, 0)


def format_timestamp_label(filename: str) -> str:
    stem = Path(filename).stem
    m = TIMESTAMP_RE.match(stem)
    if m:
        return f"t={int(m.group(1))}ms"
    return stem


def discover_matched_frames(
    flutter_dir: Path, nsh_dir: Path
) -> Tuple[List[str], List[str], List[str]]:
    fl_files = {p.name for p in flutter_dir.iterdir() if p.is_file() and p.suffix.lower() == ".png"}
    ns_files = {p.name for p in nsh_dir.iterdir() if p.is_file() and p.suffix.lower() == ".png"}

    matched = sorted(fl_files & ns_files, key=lambda n: (natural_sort_key(n), n))
    only_fl = sorted(fl_files - ns_files)
    only_ns = sorted(ns_files - fl_files)
    return matched, only_fl, only_ns


def compute_frame_diff(
    flutter_path: Path,
    nsh_path: Path,
    threshold: int = 12,
    amplify: int = 4,
) -> Tuple[Image.Image, Image.Image, Image.Image, FrameMetrics]:
    fl = Image.open(flutter_path).convert("RGBA")
    ns = Image.open(nsh_path).convert("RGBA")

    w, h = fl.size
    if ns.size != (w, h):
        ns = ns.resize((w, h), Image.Resampling.LANCZOS)

    fl_rgb = fl.convert("RGB")
    ns_rgb = ns.convert("RGB")
    diff_raw = ImageChops.difference(fl_rgb, ns_rgb)

    total_abs = 0
    close_pixels = 0
    heat_data: List[Tuple[int, int, int]] = []

    raw_pixels = (
        diff_raw.get_flattened_data()
        if hasattr(diff_raw, "get_flattened_data")
        else diff_raw.getdata()
    )
    for dr, dg, db in raw_pixels:
        total_abs += dr + dg + db
        dmax = dr if dr >= dg and dr >= db else (dg if dg >= db else db)
        if dmax <= threshold:
            close_pixels += 1
        amp = dmax * amplify
        if amp > 255:
            amp = 255
        heat_data.append((amp, int(amp * 0.2), int(amp * 0.6)))

    heat = Image.new("RGB", (w, h))
    heat.putdata(heat_data)

    total_pixels = w * h
    mae = total_abs / (total_pixels * 3) if total_pixels else 0.0
    match_pct = (close_pixels / total_pixels) * 100.0 if total_pixels else 0.0

    metrics = FrameMetrics(
        filename=flutter_path.name,
        label=format_timestamp_label(flutter_path.name),
        width=w,
        height=h,
        mae=round(mae, 4),
        match_pct=round(match_pct, 2),
        threshold=threshold,
    )
    return fl_rgb, ns_rgb, heat, metrics


def match_color(match_pct: float) -> Tuple[int, int, int]:
    if match_pct >= 95.0:
        return TEXT_PASS
    if match_pct >= 85.0:
        return TEXT_WARN
    return TEXT_FAIL


def truncate_text(text: str, max_chars: int) -> str:
    if len(text) <= max_chars:
        return text
    if max_chars <= 3:
        return text[:max_chars]
    return text[: max_chars - 3] + "..."


def make_motion_filmstrip(
    flutter_dir: Path,
    nsh_dir: Path,
    out_path: Path,
    title: Optional[str] = None,
    threshold: int = 12,
    amplify: int = 4,
    json_out: Optional[Path] = None,
) -> dict:
    if not flutter_dir.is_dir():
        raise FileNotFoundError(f"Flutter frame directory not found: {flutter_dir}")
    if not nsh_dir.is_dir():
        raise FileNotFoundError(f"NSH frame directory not found: {nsh_dir}")

    matched, only_fl, only_ns = discover_matched_frames(flutter_dir, nsh_dir)
    if only_fl:
        print(f"[WARN] Unmatched Flutter frames skipped: {', '.join(only_fl)}", file=sys.stderr)
    if only_ns:
        print(f"[WARN] Unmatched NSH frames skipped: {', '.join(only_ns)}", file=sys.stderr)
    if not matched:
        raise ValueError(
            f"No matching PNG frames found between {flutter_dir} and {nsh_dir}"
        )

    frames: List[Tuple[Image.Image, Image.Image, Image.Image, FrameMetrics]] = []
    for name in matched:
        frames.append(
            compute_frame_diff(
                flutter_dir / name,
                nsh_dir / name,
                threshold=threshold,
                amplify=amplify,
            )
        )

    avg_match_pct = sum(m.match_pct for _, _, _, m in frames) / len(frames)
    avg_mae = sum(m.mae for _, _, _, m in frames) / len(frames)
    min_frame = min((m for _, _, _, m in frames), key=lambda m: m.match_pct)

    resolved_title = title or out_path.stem

    # Layout geometry
    pad = 16
    gutter_w = 112
    col_gap = 12
    row_gap = 12
    top_header_h = 48
    col_header_h = 44

    col_widths = [max(m.width, 160) for _, _, _, m in frames]
    row_h = max(m.height for _, _, _, m in frames)

    canvas_w = pad * 2 + gutter_w + sum(col_widths) + col_gap * (len(frames) - 1)
    canvas_h = pad * 2 + top_header_h + col_header_h + row_h * 3 + row_gap * 2

    canvas = Image.new("RGB", (canvas_w, canvas_h), BG_COLOR)
    draw = ImageDraw.Draw(canvas)

    # Top title & aggregate summary bar
    draw.text((pad, pad), resolved_title, fill=TEXT_PRIMARY)
    summary_line = (
        f"Frames: {len(frames)}  |  "
        f"Avg Match(<={threshold}px): {avg_match_pct:.1f}%  |  "
        f"Min: {min_frame.match_pct:.1f}% ({min_frame.label})  |  "
        f"Avg MAE: {avg_mae:.2f}"
    )
    draw.text((pad, pad + 20), summary_line, fill=match_color(avg_match_pct))

    # Row labels in left gutter
    row_labels = [
        ("Row 1", "Flutter Latest"),
        ("Row 2", "NSH 0.11"),
        ("Row 3", f"{amplify}x Diff Heat"),
    ]
    grid_y0 = pad + top_header_h + col_header_h
    for r_idx, (r_num, r_name) in enumerate(row_labels):
        ry = grid_y0 + r_idx * (row_h + row_gap)
        label_y = ry + max(8, (row_h - 28) // 2)
        draw.text((pad, label_y), r_num, fill=TEXT_SECONDARY)
        draw.text((pad, label_y + 15), r_name, fill=TEXT_PRIMARY)

    # Columns: per-frame header + 3 stacked panels
    cur_x = pad + gutter_w
    col_header_y = pad + top_header_h
    for (fl_img, ns_img, heat_img, m), col_w in zip(frames, col_widths):
        max_chars = max(12, col_w // 6)
        frame_title = truncate_text(m.label, max_chars)
        metric_line = f"Match(<={threshold}px): {m.match_pct:.1f}%"
        mae_line = f"MAE: {m.mae:.2f} ({m.width}x{m.height})"

        draw.text((cur_x, col_header_y), frame_title, fill=TEXT_PRIMARY)
        draw.text((cur_x, col_header_y + 14), metric_line, fill=match_color(m.match_pct))
        draw.text((cur_x, col_header_y + 28), mae_line, fill=TEXT_SECONDARY)

        for r_idx, panel in enumerate((fl_img, ns_img, heat_img)):
            ry = grid_y0 + r_idx * (row_h + row_gap)
            px_offset = cur_x + (col_w - panel.width) // 2
            py_offset = ry + (row_h - panel.height) // 2
            draw.rectangle(
                [
                    px_offset - 1,
                    py_offset - 1,
                    px_offset + panel.width,
                    py_offset + panel.height,
                ],
                outline=PANEL_BORDER,
                width=1,
            )
            canvas.paste(panel, (px_offset, py_offset))

        print(
            f"  [{m.label}] Match(<={threshold}px)={m.match_pct:.1f}% | "
            f"MAE={m.mae:.2f} ({m.width}x{m.height})"
        )
        cur_x += col_w + col_gap

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path)

    report = {
        "title": resolved_title,
        "flutter_dir": str(flutter_dir),
        "nsh_dir": str(nsh_dir),
        "output_path": str(out_path),
        "threshold_px": threshold,
        "amplify": amplify,
        "frame_count": len(frames),
        "avg_match_pct": round(avg_match_pct, 2),
        "min_match_pct": min_frame.match_pct,
        "min_match_frame": min_frame.label,
        "avg_mae": round(avg_mae, 4),
        "frames": [asdict(m) for _, _, _, m in frames],
    }

    if json_out is not None:
        json_out.parent.mkdir(parents=True, exist_ok=True)
        json_out.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(
        f"[MOTION] {resolved_title}: Frames={len(frames)}, "
        f"Avg Match(<={threshold}px)={avg_match_pct:.1f}%, "
        f"Min={min_frame.match_pct:.1f}% ({min_frame.label}), "
        f"Avg MAE={avg_mae:.2f} -> {out_path}"
    )
    return report


def parse_args(argv: List[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate a 3-row motion keyframe filmstrip (Flutter / NSH / 4x Diff) and parity summary."
    )
    parser.add_argument("flutter_dir", type=Path, help="Directory of Flutter keyframe PNGs (e.g. t000.png..t300.png)")
    parser.add_argument("nsh_dir", type=Path, help="Directory of NSH keyframe PNGs with matching filenames")
    parser.add_argument("out_path", type=Path, help="Output path for the 3-row filmstrip PNG")
    parser.add_argument("--title", type=str, default=None, help="Filmstrip header title")
    parser.add_argument("--threshold", type=int, default=12, help="Per-channel pixel tolerance (default: 12)")
    parser.add_argument("--amplify", type=int, default=4, help="Diff heatmap amplification factor (default: 4)")
    parser.add_argument("--json-out", type=Path, default=None, help="Optional path to write JSON metrics summary")
    parser.add_argument(
        "--fail-below",
        type=float,
        default=None,
        help="Exit with code 2 if average Match(<=threshold)%% is below this value (e.g. 95.0)",
    )
    return parser.parse_args(argv)


def main(argv: List[str]) -> int:
    args = parse_args(argv)
    report = make_motion_filmstrip(
        flutter_dir=args.flutter_dir,
        nsh_dir=args.nsh_dir,
        out_path=args.out_path,
        title=args.title,
        threshold=args.threshold,
        amplify=args.amplify,
        json_out=args.json_out,
    )
    if args.fail_below is not None and report["avg_match_pct"] < args.fail_below:
        print(
            f"[FAIL] Avg Match(<={args.threshold}px)={report['avg_match_pct']:.1f}% < gate {args.fail_below:.1f}%",
            file=sys.stderr,
        )
        return 2
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
