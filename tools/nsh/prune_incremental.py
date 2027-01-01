#!/usr/bin/env python3
"""Prune old duplicate Rust build and incremental caches.

Supports both Cargo layouts:
1. `<target>/<profile>/incremental/<crate>-<hash>[-main|-lto]/`
2. `<target>/<profile>/build/<crate>/<16-hex-hash>/` (new Cargo build-dir layout)

Groups entries by crate and keeps only the N most recently modified directories
per crate.
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import sys
from collections import defaultdict
from pathlib import Path

INC_HASH_RE = re.compile(r"^(.+)-[0-9a-z]{10,}(?:-(?:main|lto))?$")
BUILD_HASH_RE = re.compile(r"^[0-9a-f]{16}$")


def latest_mtime(path: Path) -> float:
    mtime = path.stat().st_mtime
    try:
        with os.scandir(path) as it:
            for child in it:
                try:
                    ct = child.stat(follow_symlinks=False).st_mtime
                    if ct > mtime:
                        mtime = ct
                except OSError:
                    continue
    except OSError:
        pass
    return mtime


def dir_size_bytes(path: Path) -> int:
    total = 0
    for root, _dirs, files in os.walk(path, followlinks=False):
        for fname in files:
            fpath = os.path.join(root, fname)
            try:
                total += os.lstat(fpath).st_size
            except OSError:
                continue
    return total


def format_bytes(num_bytes: int) -> str:
    value = float(num_bytes)
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if value < 1024.0 or unit == "TB":
            return f"{value:.2f} {unit}" if unit in ("GB", "TB") else f"{value:.1f} {unit}"
        value /= 1024.0
    return f"{num_bytes} B"


def prune_incremental_dir(inc_dir: Path, keep: int, dry_run: bool) -> tuple[int, int, int]:
    groups: dict[str, list[tuple[float, Path]]] = defaultdict(list)
    with os.scandir(inc_dir) as it:
        for entry in it:
            if not entry.is_dir(follow_symlinks=False):
                continue
            match = INC_HASH_RE.match(entry.name)
            key = match.group(1) if match else entry.name
            path = Path(entry.path)
            groups[key].append((latest_mtime(path), path))

    kept = 0
    deleted = 0
    freed_bytes = 0

    for _key, items in sorted(groups.items()):
        items.sort(key=lambda pair: pair[0], reverse=True)
        kept += min(keep, len(items))
        for _mtime, path in items[keep:]:
            size = dir_size_bytes(path)
            if not dry_run:
                shutil.rmtree(path)
            deleted += 1
            freed_bytes += size

    mode = "DRY-RUN" if dry_run else "DONE"
    print(
        f"[prune:{mode}] {inc_dir}: kept {kept}, "
        f"{'would delete' if dry_run else 'deleted'} {deleted} ({format_bytes(freed_bytes)} logical)"
    )
    return kept, deleted, freed_bytes


def prune_build_dir(build_dir: Path, keep: int, dry_run: bool) -> tuple[int, int, int]:
    """Prune `<build_dir>/<crate>/<16-hex-hash>/` keeping N newest hashes per crate."""
    kept = 0
    deleted = 0
    freed_bytes = 0

    with os.scandir(build_dir) as it:
        for crate_entry in it:
            if not crate_entry.is_dir(follow_symlinks=False):
                continue
            hash_dirs: list[tuple[float, Path]] = []
            try:
                with os.scandir(crate_entry.path) as sub_it:
                    for sub in sub_it:
                        if sub.is_dir(follow_symlinks=False) and BUILD_HASH_RE.match(sub.name):
                            sub_path = Path(sub.path)
                            hash_dirs.append((latest_mtime(sub_path), sub_path))
            except OSError:
                continue

            if not hash_dirs:
                continue

            hash_dirs.sort(key=lambda pair: pair[0], reverse=True)
            kept += min(keep, len(hash_dirs))
            for _mtime, path in hash_dirs[keep:]:
                size = dir_size_bytes(path)
                if not dry_run:
                    shutil.rmtree(path)
                deleted += 1
                freed_bytes += size

    mode = "DRY-RUN" if dry_run else "DONE"
    print(
        f"[prune:{mode}] {build_dir}: kept {kept}, "
        f"{'would delete' if dry_run else 'deleted'} {deleted} ({format_bytes(freed_bytes)} logical)"
    )
    return kept, deleted, freed_bytes


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--target-dir",
        default=os.environ.get("CARGO_TARGET_DIR", "nsh/workbench/target"),
        help="Cargo target directory (default: $CARGO_TARGET_DIR or nsh/workbench/target)",
    )
    parser.add_argument(
        "--profiles",
        default="debug,release,describe",
        help="Comma-separated Cargo profile subdirectories to scan (default: debug,release,describe)",
    )
    parser.add_argument(
        "--keep",
        type=int,
        default=1,
        help="Number of most recently modified incremental dirs to keep per crate (default: 1)",
    )
    parser.add_argument(
        "--include-build",
        action="store_true",
        help="Also prune <profile>/build/<crate>/<16-hex-hash>/ directories",
    )
    parser.add_argument(
        "--keep-build",
        type=int,
        default=1,
        help="Number of most recently modified build hash dirs to keep per crate when --include-build is set (default: 1)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Preview what would be removed without deleting anything",
    )
    args = parser.parse_args()

    if args.keep < 0 or args.keep_build < 0:
        print("Error: --keep and --keep-build must be >= 0", file=sys.stderr)
        return 2

    target_dir = Path(args.target_dir)
    if not target_dir.is_dir():
        print(f"[prune] Target directory not found: {target_dir}", file=sys.stderr)
        return 1

    total_kept = 0
    total_deleted = 0
    total_freed = 0
    found_any = False

    for profile in [p.strip() for p in args.profiles.split(",") if p.strip()]:
        inc_dir = target_dir / profile / "incremental"
        if inc_dir.is_dir():
            found_any = True
            k, d, f = prune_incremental_dir(inc_dir, args.keep, args.dry_run)
            total_kept += k
            total_deleted += d
            total_freed += f

        if args.include_build:
            build_dir = target_dir / profile / "build"
            if build_dir.is_dir():
                found_any = True
                k, d, f = prune_build_dir(build_dir, args.keep_build, args.dry_run)
                total_kept += k
                total_deleted += d
                total_freed += f

    if not found_any:
        print(f"[prune] No cache directories found under {target_dir}")
        return 0

    verb = "would free" if args.dry_run else "freed"
    print(f"[prune] Total: kept {total_kept}, deleted {total_deleted}, {verb} {format_bytes(total_freed)} (logical)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
