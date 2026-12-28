#!/usr/bin/env python3
"""Reproducible read-only benchmark for ultra-HD image archives (NSH-64).

Strictly read-only against the target archive: never modifies, moves, deletes,
or copies the archive into the Git repository.
"""

from __future__ import annotations

import argparse
import concurrent.futures
import io
import json
import os
import platform
import re
import resource
import shutil
import statistics
import subprocess
import tempfile
import time
import zipfile
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

DEFAULT_ARCHIVE = "/Volumes/BOX/1Hub/EH/艾西-刻晴.zip"
IMAGE_EXTS = (".avif", ".jxl", ".webp", ".png", ".jpg", ".jpeg", ".gif", ".bmp")
_NAT_SPLIT = re.compile(r"(\d+)")


def natural_key(name: str) -> list[Any]:
    return [int(tok) if tok.isdigit() else tok.lower() for tok in _NAT_SPLIT.split(name)]


def percentile(values: list[float], p: float) -> float:
    if not values:
        return 0.0
    s = sorted(values)
    idx = (len(s) - 1) * p
    lo = int(idx)
    hi = min(lo + 1, len(s) - 1)
    frac = idx - lo
    return s[lo] + (s[hi] - s[lo]) * frac


def rss_mib() -> float:
    raw = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    # macOS reports ru_maxrss in bytes; Linux reports kilobytes.
    if platform.system() == "Darwin":
        return raw / (1024 * 1024)
    return raw / 1024


def list_image_entries(zf: zipfile.ZipFile) -> list[zipfile.ZipInfo]:
    imgs = [
        info
        for info in zf.infolist()
        if not info.is_dir() and info.filename.lower().endswith(IMAGE_EXTS)
    ]
    imgs.sort(key=lambda info: natural_key(info.filename))
    return imgs


@dataclass
class ArchiveSummary:
    path: str
    size_bytes: int
    size_mib: float
    mtime_ns: int
    total_entries: int
    image_entries: int
    compression_types: dict[str, int]
    extensions: dict[str, int]
    first_image: str
    first_image_bytes: int
    first_image_compress_type: int
    largest_image: str
    largest_image_bytes: int


def inspect_archive(path: Path) -> tuple[ArchiveSummary, float]:
    st = path.stat()
    t0 = time.perf_counter()
    with zipfile.ZipFile(path, "r") as zf:
        infos = zf.infolist()
        imgs = list_image_entries(zf)
    cold_index_ms = (time.perf_counter() - t0) * 1000.0

    ctypes: dict[str, int] = {}
    exts: dict[str, int] = {}
    for info in imgs:
        ct = "stored" if info.compress_type == zipfile.ZIP_STORED else f"type_{info.compress_type}"
        ctypes[ct] = ctypes.get(ct, 0) + 1
        ext = os.path.splitext(info.filename)[1].lower()
        exts[ext] = exts.get(ext, 0) + 1

    first = imgs[0]
    largest = max(imgs, key=lambda i: i.file_size)
    summary = ArchiveSummary(
        path=str(path),
        size_bytes=st.st_size,
        size_mib=round(st.st_size / (1024 * 1024), 2),
        mtime_ns=st.st_mtime_ns,
        total_entries=len(infos),
        image_entries=len(imgs),
        compression_types=ctypes,
        extensions=exts,
        first_image=first.filename,
        first_image_bytes=first.file_size,
        first_image_compress_type=first.compress_type,
        largest_image=largest.filename,
        largest_image_bytes=largest.file_size,
    )
    return summary, cold_index_ms


def bench_warm_index(path: Path, iterations: int) -> dict[str, float]:
    samples: list[float] = []
    for _ in range(iterations):
        t0 = time.perf_counter()
        with zipfile.ZipFile(path, "r") as zf:
            _ = list_image_entries(zf)
        samples.append((time.perf_counter() - t0) * 1000.0)
    return {
        "min_ms": round(min(samples), 3),
        "p50_ms": round(percentile(samples, 0.50), 3),
        "mean_ms": round(statistics.mean(samples), 3),
        "p95_ms": round(percentile(samples, 0.95), 3),
        "max_ms": round(max(samples), 3),
    }


def decode_with_pil(raw: bytes) -> tuple[int, int, str]:
    from PIL import Image

    with Image.open(io.BytesIO(raw)) as img:
        img.load()
        rgba = img.convert("RGB")
        return rgba.width, rgba.height, rgba.mode


def bench_first_image(path: Path, iterations: int) -> dict[str, Any]:
    with zipfile.ZipFile(path, "r") as zf:
        first = list_image_entries(zf)[0]
        # First cold-ish read in this handle
        t0 = time.perf_counter()
        raw_first = zf.read(first.filename)
        first_read_cold_ms = (time.perf_counter() - t0) * 1000.0

        # Warm reads
        warm_reads: list[float] = []
        for _ in range(iterations):
            t0 = time.perf_counter()
            _ = zf.read(first.filename)
            warm_reads.append((time.perf_counter() - t0) * 1000.0)

    # First decode (cold lib init)
    t0 = time.perf_counter()
    w, h, mode = decode_with_pil(raw_first)
    first_decode_cold_ms = (time.perf_counter() - t0) * 1000.0

    warm_decodes: list[float] = []
    for _ in range(iterations):
        t0 = time.perf_counter()
        decode_with_pil(raw_first)
        warm_decodes.append((time.perf_counter() - t0) * 1000.0)

    # Optional avifdec comparison (1 job vs default jobs)
    avifdec_res: dict[str, Any] = {}
    avifdec_bin = shutil.which("avifdec") or ("/opt/homebrew/bin/avifdec" if os.path.exists("/opt/homebrew/bin/avifdec") else None)
    if avifdec_bin and first.filename.lower().endswith(".avif"):
        with tempfile.TemporaryDirectory(prefix="nsh64_bench_") as tmpdir:
            in_file = Path(tmpdir) / "first.avif"
            out_file = Path(tmpdir) / "first.png"
            in_file.write_bytes(raw_first)
            for label, args in [("jobs_1", ["-j", "1"]), ("jobs_all", ["-j", "all"])]:
                t0 = time.perf_counter()
                proc = subprocess.run(
                    [avifdec_bin, *args, "--no-strict", str(in_file), str(out_file)],
                    capture_output=True,
                    text=True,
                )
                elapsed_ms = (time.perf_counter() - t0) * 1000.0
                avifdec_res[label] = {
                    "exit_code": proc.returncode,
                    "ms": round(elapsed_ms, 2),
                }

    # Zoom 200% simulation: full upscale vs viewport crop upscale (1920x1080 region)
    from PIL import Image

    with Image.open(io.BytesIO(raw_first)) as img:
        rgb = img.convert("RGB")
        t0 = time.perf_counter()
        _ = rgb.resize((rgb.width * 2, rgb.height * 2), Image.Resampling.BILINEAR)
        zoom_full_ms = (time.perf_counter() - t0) * 1000.0

        cw = min(rgb.width, 960)
        ch = min(rgb.height, 540)
        left = (rgb.width - cw) // 2
        top = (rgb.height - ch) // 2
        t0 = time.perf_counter()
        crop = rgb.crop((left, top, left + cw, top + ch))
        _ = crop.resize((cw * 2, ch * 2), Image.Resampling.BILINEAR)
        zoom_viewport_ms = (time.perf_counter() - t0) * 1000.0

    rgba_mib = round((w * h * 4) / (1024 * 1024), 2)
    return {
        "width": w,
        "height": h,
        "mode": mode,
        "uncompressed_rgba_mib": rgba_mib,
        "read_cold_ms": round(first_read_cold_ms, 3),
        "read_warm_p50_ms": round(percentile(warm_reads, 0.50), 3),
        "read_warm_p95_ms": round(percentile(warm_reads, 0.95), 3),
        "pil_decode_cold_ms": round(first_decode_cold_ms, 2),
        "pil_decode_warm_p50_ms": round(percentile(warm_decodes, 0.50), 2),
        "pil_decode_warm_p95_ms": round(percentile(warm_decodes, 0.95), 2),
        "avifdec": avifdec_res,
        "zoom_200_full_bilinear_ms": round(zoom_full_ms, 2),
        "zoom_200_viewport_tile_ms": round(zoom_viewport_ms, 2),
    }


def bench_page_turns(path: Path, page_count: int) -> dict[str, Any]:
    with zipfile.ZipFile(path, "r") as zf:
        imgs = list_image_entries(zf)[:page_count]
        raws: list[tuple[str, bytes, float]] = []
        for info in imgs:
            t0 = time.perf_counter()
            data = zf.read(info.filename)
            raws.append((info.filename, data, (time.perf_counter() - t0) * 1000.0))

    seq_decode_ms: list[float] = []
    seq_total_ms: list[float] = []
    for _, data, read_ms in raws:
        t0 = time.perf_counter()
        decode_with_pil(data)
        dec_ms = (time.perf_counter() - t0) * 1000.0
        seq_decode_ms.append(dec_ms)
        seq_total_ms.append(read_ms + dec_ms)

    # Parallel 2-worker decode throughput simulation (models Rust nshm prefetch queue)
    t_par0 = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        list(ex.map(lambda item: decode_with_pil(item[1]), raws))
    par_2w_wall_ms = (time.perf_counter() - t_par0) * 1000.0

    # Parallel 4-worker decode throughput simulation
    t_par4 = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        list(ex.map(lambda item: decode_with_pil(item[1]), raws))
    par_4w_wall_ms = (time.perf_counter() - t_par4) * 1000.0

    seq_wall_ms = sum(seq_decode_ms)
    return {
        "pages_tested": len(raws),
        "read_p50_ms": round(percentile([r[2] for r in raws], 0.50), 3),
        "read_p95_ms": round(percentile([r[2] for r in raws], 0.95), 3),
        "decode_p50_ms": round(percentile(seq_decode_ms, 0.50), 2),
        "decode_p95_ms": round(percentile(seq_decode_ms, 0.95), 2),
        "total_p50_ms": round(percentile(seq_total_ms, 0.50), 2),
        "total_p95_ms": round(percentile(seq_total_ms, 0.95), 2),
        "seq_decode_wall_ms": round(seq_wall_ms, 2),
        "prefetch_2w_wall_ms": round(par_2w_wall_ms, 2),
        "prefetch_4w_wall_ms": round(par_4w_wall_ms, 2),
        "prefetch_2w_speedup": round(seq_wall_ms / par_2w_wall_ms, 2) if par_2w_wall_ms > 0 else 0.0,
        "prefetch_4w_speedup": round(seq_wall_ms / par_4w_wall_ms, 2) if par_4w_wall_ms > 0 else 0.0,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NSH-64 read-only ultra-HD archive benchmark")
    parser.add_argument("--archive", default=DEFAULT_ARCHIVE, help="Read-only zip archive path")
    parser.add_argument("--iterations", type=int, default=5, help="Warm iteration count")
    parser.add_argument("--page-count", type=int, default=10, help="Pages for consecutive turn bench")
    parser.add_argument("--json-out", default="", help="Optional path to write JSON results")
    args = parser.parse_args()

    archive_path = Path(args.archive)
    if not archive_path.is_file():
        raise SystemExit(f"Archive not found: {archive_path}")

    st_before = archive_path.stat()
    summary, cold_index_ms = inspect_archive(archive_path)
    warm_index = bench_warm_index(archive_path, args.iterations)
    first_img = bench_first_image(archive_path, args.iterations)
    page_turns = bench_page_turns(archive_path, args.page_count)
    st_after = archive_path.stat()

    untouched = (st_before.st_size == st_after.st_size) and (st_before.st_mtime_ns == st_after.st_mtime_ns)

    from PIL import __version__ as pil_version, features

    result: dict[str, Any] = {
        "env": {
            "platform": platform.platform(),
            "machine": platform.machine(),
            "python": platform.python_version(),
            "pillow": pil_version,
            "pillow_avif": bool(features.check("avif")),
        },
        "archive": asdict(summary),
        "index": {
            "cold_open_and_sort_ms": round(cold_index_ms, 3),
            "warm": warm_index,
        },
        "first_image": first_img,
        "page_turns": page_turns,
        "peak_rss_mib": round(rss_mib(), 2),
        "archive_untouched": untouched,
    }

    if args.json_out:
        out_path = Path(args.json_out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if untouched else 2


if __name__ == "__main__":
    raise SystemExit(main())
