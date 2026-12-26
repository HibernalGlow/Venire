#!/usr/bin/env python3
"""Mirror the reusable Flutter-GPUI host package and Zed GPUI patches from
Venire into a standalone repository without nesting any git submodules.

Usage:
  # Stage a clean export directory locally (no network):
  python3 tools/skwir/sync_gpui_host.py

  # Stage, commit, and push via `gh` CLI credentials (no SSH key issues):
  python3 tools/skwir/sync_gpui_host.py --push
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import shutil
import stat
import subprocess as sp

from prepare import LOCK, prepare

ROOT = Path(__file__).resolve().parents[2]
PKG_SRC = ROOT / "flutter/packages/flutter_gpui_host"

DEFAULT_OUT = ROOT / "build/flutter_gpui_host_export"
DEFAULT_REPO = "HibernalGlow/flutter_gpui_host"

PACKAGE_MACOS_SH = """#!/bin/bash
# Package one or more architecture-specific GPUI .dylib builds into a macOS app
# bundle's Frameworks directory with @rpath install name and code signing.
#
# Usage:
#   ./scripts/package_macos.sh <output_dylib> <input_dylib_arch1> [input_dylib_arch2 ...]
set -euo pipefail
output="${1:?expected destination .dylib path inside Frameworks/}"
shift
if [[ $# -lt 1 ]]; then
  echo "Expected at least one input .dylib" >&2
  exit 1
fi
mkdir -p "$(dirname "$output")"
xcrun lipo -create "$@" -output "$output"
chmod +x "$output"
xcrun install_name_tool -id "@rpath/$(basename "$output")" "$output"
if [[ "${CODE_SIGNING_ALLOWED:-YES}" != NO ]]; then
  codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY:--}" "$output"
fi
"""

VERIFY_MACOS_SH = """#!/bin/bash
# Verify packaged .dylib install name, code signature, and exported C ABI symbols.
#
# Usage:
#   ./scripts/verify_macos.sh <path/to/libmy_gpui_view.dylib> [symbol_prefix]
set -euo pipefail
lib="${1:?expected path to packaged .dylib}"
prefix="${2:-gpui_host}"
test -s "$lib"
codesign --verify --strict --all-architectures "$lib"
name="$(basename "$lib")"
for arch in $(xcrun lipo -archs "$lib"); do
  xcrun otool -arch "$arch" -D "$lib" | grep -Fx "@rpath/$name"
  exports=$(xcrun nm -arch "$arch" -gjU "$lib")
  for symbol in bind command create drop frame next_target; do
    grep -Fxq "_${prefix}_${symbol}" <<< "$exports" || {
      echo "Missing export _${prefix}_${symbol} ($arch)" >&2
      exit 1
    }
  done
done
echo "Verified $lib ($prefix)"
"""

GITIGNORE = """.DS_Store
.dart_tool/
build/
target/
*.lock
"""


def write_executable(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    path.chmod(path.stat().st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)


def strip_workspace_resolution(pubspec_text: str) -> str:
    lines = [
        line for line in pubspec_text.splitlines()
        if line.strip() != "resolution: workspace"
    ]
    return "\n".join(lines) + "\n"


def normalize_host_frame(rs_text: str) -> str:
    return rs_text.replace("venire_skwir_", "gpui_host_")


def sync_tree(out: Path) -> None:
    if out.exists():
        for child in list(out.iterdir()):
            if child.name == ".git":
                continue
            if child.is_dir():
                shutil.rmtree(child)
            else:
                child.unlink()
    else:
        out.mkdir(parents=True, exist_ok=True)

    # 1. packages/flutter_gpui_host/ (excluding rust/, build/, .dart_tool/)
    pkg_dst = out / "packages/flutter_gpui_host"
    shutil.copytree(
        PKG_SRC,
        pkg_dst,
        ignore=shutil.ignore_patterns(
            "rust", ".dart_tool", "build", "pubspec.lock", ".DS_Store"
        ),
    )
    pubspec = pkg_dst / "pubspec.yaml"
    pubspec.write_text(
        strip_workspace_resolution(pubspec.read_text(encoding="utf-8")),
        encoding="utf-8",
    )

    # 2. rust/gpui_flutter_host/
    shutil.copytree(
        PKG_SRC / "rust/gpui_flutter_host",
        out / "rust/gpui_flutter_host",
        ignore=shutil.ignore_patterns("target", ".DS_Store"),
    )

    # 3. patches/zed/ (GPUI-only patches, zero Skwir files)
    patches_dst = out / "patches/zed"
    patches_dst.mkdir(parents=True, exist_ok=True)
    # Export only the generic GPUI deltas for consumers of flutter_gpui_host.
    # These generated files are never inputs to a Skwir build.
    source = prepare()
    crates = source / "vendor/zed/crates"
    for name, paths in {
        "macos": ["gpui_apple/src/metal_renderer.rs", "gpui_macos/src/events.rs",
                  "gpui_macos/src/platform.rs", "gpui_macos/src/window_appearance.rs",
                  "gpui_platform/src/gpui_platform.rs"],
        "window": ["gpui_macos/src/window.rs"],
    }.items():
        delta = sp.check_output(
            ["git", "-C", source, "diff", "--no-ext-diff", "--no-color",
             LOCK["upstream"], "--", *["vendor/zed/crates/" + path for path in paths]]
        )
        if not delta:
            raise ValueError(f"Missing GPUI host changes for {name}")
        (patches_dst / f"{name}.patch").write_bytes(delta)
    shutil.copy2(crates / "gpui_apple/src/metal_target.rs", patches_dst)
    host_frame = (crates / "gpui_macos/src/host_frame.rs").read_text(encoding="utf-8")
    (patches_dst / "host_frame.rs").write_text(
        normalize_host_frame(host_frame), encoding="utf-8"
    )

    # 4. scripts/
    write_executable(out / "scripts/package_macos.sh", PACKAGE_MACOS_SH)
    write_executable(out / "scripts/verify_macos.sh", VERIFY_MACOS_SH)

    # 5. Root metadata
    shutil.copy2(PKG_SRC / "README.md", out / "README.md")
    shutil.copy2(PKG_SRC / "LICENSE", out / "LICENSE")
    (out / ".gitignore").write_text(GITIGNORE, encoding="utf-8")


def resolve_gh_remote(repo: str) -> str:
    gh = shutil.which("gh") or "/opt/homebrew/bin/gh"
    url = sp.run(
        [gh, "repo", "view", repo, "--json", "url", "-q", ".url"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return url if url.endswith(".git") else f"{url}.git"


def commit_and_push(out: Path, repo: str, remote: str, branch: str, message: str) -> None:
    gh = shutil.which("gh") or "/opt/homebrew/bin/gh"
    target_remote = remote or resolve_gh_remote(repo)
    if not (out / ".git").exists():
        sp.run(["git", "init", "-b", branch], cwd=out, check=True)
    remotes = sp.run(
        ["git", "remote"], cwd=out, capture_output=True, text=True, check=True
    ).stdout.split()
    if "origin" in remotes:
        sp.run(["git", "remote", "set-url", "origin", target_remote], cwd=out, check=True)
    else:
        sp.run(["git", "remote", "add", "origin", target_remote], cwd=out, check=True)
    sp.run(["git", "add", "-A"], cwd=out, check=True)
    status = sp.run(
        ["git", "status", "--porcelain"], cwd=out, capture_output=True, text=True, check=True
    ).stdout.strip()
    if status:
        sp.run(["git", "commit", "-m", message], cwd=out, check=True)
    else:
        print("No changes to commit.")
    # Force Git to authenticate through `gh` rather than any ambient SSH key.
    sp.run(
        [
            "git",
            "-c",
            "credential.helper=",
            "-c",
            f"credential.helper=!{gh} auth git-credential",
            "push",
            "-u",
            "origin",
            branch,
        ],
        cwd=out,
        check=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--push", action="store_true")
    parser.add_argument("--repo", default=os.environ.get("GPUI_HOST_REPO", DEFAULT_REPO))
    parser.add_argument("--remote", default=os.environ.get("GPUI_HOST_REMOTE", ""))
    parser.add_argument("--branch", default="main")
    parser.add_argument(
        "--message",
        default="chore: sync flutter_gpui_host from Venire",
    )
    args = parser.parse_args()

    sync_tree(args.out)
    print(f"Exported standalone repo to {args.out}")
    if args.push:
        commit_and_push(args.out, args.repo, args.remote, args.branch, args.message)


if __name__ == "__main__":
    main()
