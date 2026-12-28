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
        rgb = img.convert("RGB")
        return rgb.width, rgb.height, rgb.mode


def bench_first_image(path: Path, iterations: int) -> dict[str, Any]:
    with zipfile.ZipFile(path, "r") as zf:
        first = list_image_entries(zf)[0]
        t0 = time.perf_counter()
        raw_first = zf.read(first.filename)
        first_read_cold_ms = (time.perf_counter() - t0) * 1000.0

        warm_reads: list[float] = []
        for _ in range(iterations):
            t0 = time.perf_counter()
            _ = zf.read(first.filename)
            warm_reads.append((time.perf_counter() - t0) * 1000.0)

    t0 = time.perf_counter()
    w, h, mode = decode_with_pil(raw_first)
    first_decode_cold_ms = (time.perf_counter() - t0) * 1000.0

    warm_decodes: list[float] = []
    for _ in range(iterations):
        t0 = time.perf_counter()
        decode_with_pil(raw_first)
        warm_decodes.append((time.perf_counter() - t0) * 1000.0)

    avifdec_res: dict[str, Any] = {}
    avifdec_bin = shutil.which("avifdec") or (
        "/opt/homebrew/bin/avifdec" if os.path.exists("/opt/homebrew/bin/avifdec") else None
    )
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

    t_par0 = time.perf_counter()
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
        list(ex.map(lambda item: decode_with_pil(item[1]), raws))
    par_2w_wall_ms = (time.perf_counter() - t_par0) * 1000.0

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


def scan_archive_distribution(path: Path) -> dict[str, Any]:
    """Read-only full directory & resolution header scan (no full pixel decode)."""
    from PIL import Image

    t0 = time.perf_counter()
    res_counts: dict[str, int] = {}
    orientations = {"landscape": 0, "portrait": 0, "square": 0}
    directories: dict[str, int] = {}
    deflate_entries: list[dict[str, Any]] = []
    file_sizes: list[int] = []
    read_times_ms: list[float] = []
    total_compressed_bytes = 0
    total_uncompressed_bytes = 0
    total_raw_rgba_bytes = 0
    page_raw_rgba_bytes: list[int] = []
    header_failures = 0

    with zipfile.ZipFile(path, "r") as zf:
        imgs = list_image_entries(zf)
        for info in imgs:
            parent = os.path.dirname(info.filename) or "."
            directories[parent] = directories.get(parent, 0) + 1
            file_sizes.append(info.file_size)
            total_uncompressed_bytes += info.file_size
            total_compressed_bytes += info.compress_size

            tr0 = time.perf_counter()
            raw = zf.read(info.filename)
            rt = (time.perf_counter() - tr0) * 1000.0
            read_times_ms.append(rt)

            w = h = 0
            try:
                with Image.open(io.BytesIO(raw)) as img:
                    w, h = img.size
            except Exception:
                header_failures += 1

            if w > 0 and h > 0:
                res_key = f"{w}x{h}"
                res_counts[res_key] = res_counts.get(res_key, 0) + 1
                if w > h:
                    orientations["landscape"] += 1
                elif h > w:
                    orientations["portrait"] += 1
                else:
                    orientations["square"] += 1
                rgba_b = w * h * 4
                total_raw_rgba_bytes += rgba_b
                page_raw_rgba_bytes.append(rgba_b)

            if info.compress_type != zipfile.ZIP_STORED:
                ratio = (info.compress_size / info.file_size * 100.0) if info.file_size > 0 else 0.0
                deflate_entries.append({
                    "name": os.path.basename(info.filename),
                    "compress_type": info.compress_type,
                    "file_size_bytes": info.file_size,
                    "compress_size_bytes": info.compress_size,
                    "ratio_pct": round(ratio, 2),
                    "resolution": f"{w}x{h}" if w and h else "unknown",
                    "read_ms": round(rt, 2),
                })

    elapsed_ms = (time.perf_counter() - t0) * 1000.0
    return {
        "scan_wall_ms": round(elapsed_ms, 2),
        "directories": directories,
        "image_count": len(file_sizes),
        "header_failures": header_failures,
        "resolution_distribution": dict(sorted(res_counts.items(), key=lambda kv: -kv[1])),
        "orientation_distribution": orientations,
        "file_size_bytes": {
            "min": min(file_sizes) if file_sizes else 0,
            "p50": int(percentile([float(x) for x in file_sizes], 0.50)),
            "p95": int(percentile([float(x) for x in file_sizes], 0.95)),
            "max": max(file_sizes) if file_sizes else 0,
            "total": total_uncompressed_bytes,
        },
        "total_compressed_bytes": total_compressed_bytes,
        "total_raw_rgba_mib": round(total_raw_rgba_bytes / (1024 * 1024), 2),
        "total_raw_rgba_gib": round(total_raw_rgba_bytes / (1024 * 1024 * 1024), 2),
        "avg_page_raw_rgba_mib": round(
            (total_raw_rgba_bytes / len(page_raw_rgba_bytes)) / (1024 * 1024), 2
        ) if page_raw_rgba_bytes else 0.0,
        "read_p50_ms": round(percentile(read_times_ms, 0.50), 3),
        "read_p95_ms": round(percentile(read_times_ms, 0.95), 3),
        "deflate_entries": deflate_entries,
        "page_raw_rgba_bytes": page_raw_rgba_bytes,
    }


def bench_thumbnails(path: Path, thumb_count: int, max_edge: int) -> dict[str, Any]:
    """Benchmark thumbnail generation (downscale + raw RGBA footprint + WebP encode)."""
    from PIL import Image

    with zipfile.ZipFile(path, "r") as zf:
        imgs = list_image_entries(zf)[:thumb_count]
        raws = [zf.read(info.filename) for info in imgs]

    decode_ms: list[float] = []
    bilinear_ms: list[float] = []
    lanczos_ms: list[float] = []
    webp_encode_ms: list[float] = []
    thumb_raw_bytes: list[int] = []
    thumb_webp_bytes: list[int] = []

    for data in raws:
        t0 = time.perf_counter()
        with Image.open(io.BytesIO(data)) as img:
            img.load()
            rgb = img.convert("RGB")
        decode_ms.append((time.perf_counter() - t0) * 1000.0)

        w, h = rgb.size
        scale = min(1.0, max_edge / max(w, h))
        tw = max(1, int(round(w * scale)))
        th = max(1, int(round(h * scale)))
        thumb_raw_bytes.append(tw * th * 4)

        tb0 = time.perf_counter()
        tb = rgb.resize((tw, th), Image.Resampling.BILINEAR)
        bilinear_ms.append((time.perf_counter() - tb0) * 1000.0)

        tl0 = time.perf_counter()
        _ = rgb.resize((tw, th), Image.Resampling.LANCZOS)
        lanczos_ms.append((time.perf_counter() - tl0) * 1000.0)

        te0 = time.perf_counter()
        buf = io.BytesIO()
        tb.save(buf, format="WEBP", quality=80)
        webp_encode_ms.append((time.perf_counter() - te0) * 1000.0)
        thumb_webp_bytes.append(buf.tell())

    n = len(raws)
    avg_thumb_rgba_kib = (statistics.mean(thumb_raw_bytes) / 1024.0) if n else 0.0
    avg_webp_kib = (statistics.mean(thumb_webp_bytes) / 1024.0) if n else 0.0
    return {
        "pages_tested": n,
        "max_edge_px": max_edge,
        "decode_p50_ms": round(percentile(decode_ms, 0.50), 2),
        "decode_p95_ms": round(percentile(decode_ms, 0.95), 2),
        "bilinear_resize_p50_ms": round(percentile(bilinear_ms, 0.50), 2),
        "bilinear_resize_p95_ms": round(percentile(bilinear_ms, 0.95), 2),
        "lanczos_resize_p50_ms": round(percentile(lanczos_ms, 0.50), 2),
        "lanczos_resize_p95_ms": round(percentile(lanczos_ms, 0.95), 2),
        "webp_q80_encode_p50_ms": round(percentile(webp_encode_ms, 0.50), 2),
        "webp_q80_encode_p95_ms": round(percentile(webp_encode_ms, 0.95), 2),
        "avg_thumb_rgba_kib": round(avg_thumb_rgba_kib, 2),
        "avg_thumb_webp_kib": round(avg_webp_kib, 2),
        "batch_wall_bilinear_incl_decode_ms": round(sum(decode_ms) + sum(bilinear_ms), 2),
    }


def _simulate_lru_scenario(
    page_raw_bytes: list[int],
    *,
    name: str,
    max_pages: int,
    max_raw_pages: int,
    budget_bytes: int,
    prerendered_bytes: int,
    trim_warning_at: list[int] | None = None,
    trim_critical_at: list[int] | None = None,
) -> dict[str, Any]:
    """Deterministic simulation mirroring `RossiPageLruCache` invariants."""
    entries: list[dict[str, Any]] = []
    pinned: int | None = None
    peak_bytes = 0
    peak_over_budget = 0
    evictions = 0
    raw_downgrades = 0
    hits = 0
    misses = 0

    def total_bytes() -> int:
        return sum(e["raw"] + e["pre"] for e in entries)

    def enforce() -> None:
        nonlocal evictions, raw_downgrades, peak_bytes, peak_over_budget
        raw_cnt = sum(1 for e in entries if e["raw"] > 0)
        for e in entries:
            if raw_cnt <= max_raw_pages:
                break
            if e["idx"] != pinned and e["raw"] > 0 and e["pre"] > 0:
                e["raw"] = 0
                raw_cnt -= 1
                raw_downgrades += 1
        while len(entries) > max_pages or total_bytes() > budget_bytes:
            at = next((i for i, e in enumerate(entries) if e["idx"] != pinned), -1)
            if at < 0:
                break
            entries.pop(at)
            evictions += 1
        cur = total_bytes()
        if cur > peak_bytes:
            peak_bytes = cur
        over = max(0, cur - budget_bytes)
        if over > peak_over_budget:
            peak_over_budget = over

    def touch_or_insert(idx: int) -> None:
        nonlocal hits, misses
        at = next((i for i, e in enumerate(entries) if e["idx"] == idx), -1)
        if at >= 0:
            hits += 1
            item = entries.pop(at)
            if item["raw"] == 0:
                item["raw"] = page_raw_bytes[idx]
            entries.append(item)
        else:
            misses += 1
            entries.append({"idx": idx, "raw": page_raw_bytes[idx], "pre": prerendered_bytes})
        enforce()

    n = len(page_raw_bytes)
    warn_set = set(trim_warning_at or [])
    crit_set = set(trim_critical_at or [])
    for cur in range(n):
        pinned = cur
        touch_or_insert(cur)
        if cur + 1 < n:
            touch_or_insert(cur + 1)
        if cur >= 2 and cur % 5 == 0:
            touch_or_insert(cur - 2)
        if cur in warn_set:
            for e in entries:
                if e["idx"] != pinned and e["pre"] > 0 and e["raw"] > 0:
                    e["raw"] = 0
                    raw_downgrades += 1
            while len(entries) > 4:
                at = next((i for i, e in enumerate(entries) if e["idx"] != pinned), -1)
                if at < 0:
                    break
                entries.pop(at)
                evictions += 1
        if cur in crit_set:
            kept = [e for e in entries if e["idx"] == pinned]
            evictions += len(entries) - len(kept)
            entries[:] = kept

    pinned_retained = any(e["idx"] == pinned for e in entries) if pinned is not None else True
    total_accesses = hits + misses
    return {
        "scenario": name,
        "limits": {
            "max_pages": max_pages,
            "max_raw_pages": max_raw_pages,
            "budget_mib": round(budget_bytes / (1024 * 1024), 2),
            "prerendered_viewport_mib": round(prerendered_bytes / (1024 * 1024), 2),
        },
        "peak_mib": round(peak_bytes / (1024 * 1024), 2),
        "peak_over_budget_mib": round(peak_over_budget / (1024 * 1024), 2),
        "end_entries": len(entries),
        "end_mib": round(total_bytes() / (1024 * 1024), 2),
        "hits": hits,
        "misses": misses,
        "hit_rate_pct": round((hits / total_accesses * 100.0) if total_accesses else 0.0, 2),
        "raw_downgrades": raw_downgrades,
        "evictions": evictions,
        "pinned_retained": pinned_retained,
    }


def bench_memory_budget(page_raw_bytes: list[int]) -> dict[str, Any]:
    """Compare naive 16-raw-page cache vs Rossi dual-track LRU budgets."""
    viewport_prerendered = 1920 * 1209 * 4  # ~8.86 MiB desktop Retina-class frame
    mib = 1024 * 1024
    return {
        "pages": len(page_raw_bytes),
        "scenarios": [
            _simulate_lru_scenario(
                page_raw_bytes,
                name="naive_16_raw_no_byte_cap",
                max_pages=16,
                max_raw_pages=16,
                budget_bytes=16 * 1024 * mib,
                prerendered_bytes=0,
            ),
            _simulate_lru_scenario(
                page_raw_bytes,
                name="rossi_desktop_1gib_dual_track",
                max_pages=16,
                max_raw_pages=3,
                budget_bytes=1024 * mib,
                prerendered_bytes=viewport_prerendered,
                trim_warning_at=[20],
                trim_critical_at=[35],
            ),
            _simulate_lru_scenario(
                page_raw_bytes,
                name="rossi_mobile_512mib_dual_track",
                max_pages=8,
                max_raw_pages=1,
                budget_bytes=512 * mib,
                prerendered_bytes=585 * 1209 * 4,
                trim_warning_at=[20],
                trim_critical_at=[35],
            ),
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="NSH-64 read-only ultra-HD archive benchmark")
    parser.add_argument("--archive", default=DEFAULT_ARCHIVE, help="Read-only zip archive path")
    parser.add_argument("--iterations", type=int, default=5, help="Warm iteration count")
    parser.add_argument("--page-count", type=int, default=10, help="Pages for consecutive turn bench")
    parser.add_argument("--thumb-count", type=int, default=10, help="Pages for thumbnail bench")
    parser.add_argument("--thumb-max-edge", type=int, default=320, help="Thumbnail max edge pixels")
    parser.add_argument("--no-scan-all", action="store_true", help="Skip full 40-page header scan")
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
    thumbnails = bench_thumbnails(archive_path, args.thumb_count, args.thumb_max_edge)
    distribution: dict[str, Any] | None = None
    memory_budget: dict[str, Any] | None = None
    if not args.no_scan_all:
        distribution = scan_archive_distribution(archive_path)
        raw_list = distribution.pop("page_raw_rgba_bytes", [])
        memory_budget = bench_memory_budget(raw_list)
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
        "thumbnails": thumbnails,
        "distribution": distribution,
        "memory_budget": memory_budget,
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
