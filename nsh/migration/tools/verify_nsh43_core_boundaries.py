#!/usr/bin/env python3
"""NSH-43 boundary contract checker for pure Rust `core/` vs FRB / `nshm` adapters.

Enforces:
1. All real crates under `core/` (excluding `vendor/` symlinks) have ZERO NSH / `nsh-core` / `nshm` / `longbridge` dependencies.
2. No `core/` crate has an unconditional `flutter_rust_bridge` dependency:
   - Crates with legacy Flutter FRB adapters (`venire_novel_core`, `venire_bubbles_core`) MUST gate `flutter_rust_bridge` behind an optional `frb` feature (`optional = true`) and `#[cfg(feature = "frb")]` module guards.
   - All other `core/` crates MUST have zero `flutter_rust_bridge` dependencies.
3. `core/venire_bubbles_core/src/ffi.rs` exports the 5 shared pure-Rust JSON contract helpers as `pub fn`.
4. All `nsh/workbench/ext/*-nshm` crates have ZERO `flutter_rust_bridge` dependencies and link FRB-gated `core/` crates with `default-features = false`.
5. Optional `--cargo-tree`: runs `cargo tree --offline` to prove zero `flutter_rust_bridge` / `nsh-core` leakage in resolved dependency graphs.
6. Optional `--check-vendor-clean`: verifies `vendor/` has zero modifications.
"""

from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys
from pathlib import Path

FRB_GATED_CORE_CRATES = {"venire_novel_core", "venire_bubbles_core"}
NSH_FORBIDDEN_RE = re.compile(r"\b(nsh[-_]core|nsh[-_]macros|nshm|longbridge)\b", re.IGNORECASE)
FRB_DEP_RE = re.compile(r"^\s*flutter_rust_bridge\s*=", re.MULTILINE)
REQUIRED_BUBBLES_PUB_FNS = (
    "create_engine_from_json",
    "dispatch_engine_json",
    "snapshot_engine_json",
    "resolve_placement_json",
    "estimate_bytes_json",
)


def real_core_crates(repo_root: Path) -> list[Path]:
    core_dir = repo_root / "core"
    crates: list[Path] = []
    for entry in sorted(core_dir.iterdir()):
        if entry.is_symlink() or not entry.is_dir():
            continue
        if (entry / "Cargo.toml").is_file():
            crates.append(entry)
    return crates


def check_core_crates(repo_root: Path) -> list[str]:
    errors: list[str] = []
    crates = real_core_crates(repo_root)
    if len(crates) < 15:
        errors.append(f"Expected >= 15 real crates in core/, found {len(crates)}")

    for crate in crates:
        name = crate.name
        cargo_toml = (crate / "Cargo.toml").read_text(encoding="utf-8")

        # 1. Zero NSH / longbridge in Cargo.toml
        if NSH_FORBIDDEN_RE.search(cargo_toml):
            errors.append(f"core/{name}/Cargo.toml contains forbidden NSH/longbridge reference")

        # 2. FRB dependency check
        has_frb_dep = bool(FRB_DEP_RE.search(cargo_toml))
        if name in FRB_GATED_CORE_CRATES:
            if has_frb_dep:
                if "optional = true" not in cargo_toml:
                    errors.append(
                        f"core/{name}/Cargo.toml must declare flutter_rust_bridge with optional = true"
                    )
                if 'frb = ["dep:flutter_rust_bridge"]' not in cargo_toml:
                    errors.append(
                        f'core/{name}/Cargo.toml must gate frb feature via frb = ["dep:flutter_rust_bridge"]'
                    )
                lib_rs = (crate / "src" / "lib.rs").read_text(encoding="utf-8")
                if not re.search(
                    r'#\[cfg\(feature\s*=\s*"frb"\)\]\s*pub\s+mod\s+frb_api;', lib_rs
                ):
                    errors.append(
                        f'core/{name}/src/lib.rs must guard `pub mod frb_api;` with #[cfg(feature = "frb")]'
                    )
                if not re.search(
                    r'#\[cfg\(feature\s*=\s*"frb"\)\]\s*mod\s+frb_generated;', lib_rs
                ):
                    errors.append(
                        f'core/{name}/src/lib.rs must guard `mod frb_generated;` with #[cfg(feature = "frb")]'
                    )
        else:
            if has_frb_dep:
                errors.append(f"core/{name}/Cargo.toml must NOT depend on flutter_rust_bridge")

        # 3. Scan src/**/*.rs for NSH leakage
        src_dir = crate / "src"
        if src_dir.is_dir():
            for rs_file in sorted(src_dir.rglob("*.rs")):
                content = rs_file.read_text(encoding="utf-8")
                for lineno, line in enumerate(content.splitlines(), start=1):
                    stripped = line.strip()
                    if stripped.startswith("//"):
                        continue
                    if NSH_FORBIDDEN_RE.search(stripped):
                        rel = rs_file.relative_to(repo_root)
                        errors.append(f"{rel}:{lineno} contains forbidden NSH reference: {stripped}")

    # 4. Verify core/venire_bubbles_core/src/ffi.rs exports the 5 shared pub fn helpers
    bubbles_ffi = repo_root / "core" / "venire_bubbles_core" / "src" / "ffi.rs"
    ffi_text = bubbles_ffi.read_text(encoding="utf-8")
    for fn_name in REQUIRED_BUBBLES_PUB_FNS:
        if not re.search(rf"^\s*pub\s+fn\s+{re.escape(fn_name)}\b", ffi_text, re.MULTILINE):
            errors.append(
                f"core/venire_bubbles_core/src/ffi.rs must expose `pub fn {fn_name}` (not pub(crate))"
            )

    return errors


def check_nshm_crates(repo_root: Path) -> list[str]:
    errors: list[str] = []
    ext_dir = repo_root / "nsh" / "workbench" / "ext"
    if not ext_dir.is_dir():
        return [f"Missing directory: {ext_dir}"]

    nshm_crates = sorted(
        d for d in ext_dir.iterdir() if d.is_dir() and d.name.endswith("-nshm") and (d / "Cargo.toml").is_file()
    )
    if not nshm_crates:
        return ["No *-nshm crates found under nsh/workbench/ext/"]

    for crate in nshm_crates:
        cargo_toml = (crate / "Cargo.toml").read_text(encoding="utf-8")
        if "flutter_rust_bridge" in cargo_toml:
            errors.append(f"{crate.relative_to(repo_root)}/Cargo.toml must NOT depend on flutter_rust_bridge")
        for gated in FRB_GATED_CORE_CRATES:
            if re.search(rf"^\s*{re.escape(gated)}\s*=", cargo_toml, re.MULTILINE):
                line = next(
                    l for l in cargo_toml.splitlines() if re.match(rf"^\s*{re.escape(gated)}\s*=", l)
                )
                if "default-features = false" not in line:
                    errors.append(
                        f"{crate.relative_to(repo_root)}/Cargo.toml links {gated} without `default-features = false`"
                    )

    return errors


def check_cargo_trees(repo_root: Path) -> list[str]:
    errors: list[str] = []
    env = os.environ.copy()
    env["PATH"] = f"/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/Users/glow/.cargo/bin:{env.get('PATH', '')}"
    env.setdefault("RUSTUP_HOME", "/Users/glow/.rustup")
    env.setdefault("CARGO_HOME", "/Users/glow/.cargo")
    env.setdefault("CARGO_TARGET_DIR", str(repo_root / "nsh" / "workbench" / "target"))

    checks = [
        ("core/venire_novel_core/Cargo.toml", ["--no-default-features"], ["flutter_rust_bridge", "nsh-core"]),
        ("core/venire_bubbles_core/Cargo.toml", ["--no-default-features"], ["flutter_rust_bridge", "nsh-core"]),
        ("nsh/workbench/ext/venire-novel-nshm/Cargo.toml", [], ["flutter_rust_bridge"]),
        ("nsh/workbench/ext/venire-bubbles-nshm/Cargo.toml", [], ["flutter_rust_bridge"]),
        ("nsh/workbench/ext/venire-state-nshm/Cargo.toml", [], ["flutter_rust_bridge"]),
    ]

    for manifest, extra_args, forbidden in checks:
        cmd = ["cargo", "tree", "--offline", "--manifest-path", manifest, *extra_args]
        proc = subprocess.run(
            cmd, cwd=repo_root, env=env, capture_output=True, text=True, check=False
        )
        if proc.returncode != 0:
            errors.append(f"`{' '.join(cmd)}` failed (rc={proc.returncode}): {proc.stderr.strip()}")
            continue
        for token in forbidden:
            if token in proc.stdout:
                errors.append(f"Forbidden dependency `{token}` leaked into `{manifest}` ({' '.join(extra_args)})")

    return errors


def check_vendor_clean(repo_root: Path) -> list[str]:
    proc = subprocess.run(
        ["git", "status", "--porcelain", "vendor"],
        cwd=repo_root,
        capture_output=True,
        text=True,
        check=False,
    )
    if proc.returncode != 0:
        return [f"git status vendor failed (rc={proc.returncode}): {proc.stderr.strip()}"]
    dirty = [line for line in proc.stdout.splitlines() if line.strip()]
    if dirty:
        return [f"vendor/ must remain clean, found changes: {dirty}"]
    return []


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify NSH-43 core/ vs FRB/nshm boundaries.")
    parser.add_argument("--cargo-tree", action="store_true", help="Also run `cargo tree --offline` boundary checks.")
    parser.add_argument("--check-vendor-clean", action="store_true", help="Also verify `vendor/` has zero git modifications.")
    args = parser.parse_args()

    repo_root = Path(__file__).resolve().parents[3]
    errors: list[str] = []
    errors.extend(check_core_crates(repo_root))
    errors.extend(check_nshm_crates(repo_root))
    if args.cargo_tree:
        errors.extend(check_cargo_trees(repo_root))
    if args.check_vendor_clean:
        errors.extend(check_vendor_clean(repo_root))

    crates = real_core_crates(repo_root)
    if errors:
        print(f"FAIL: NSH-43 boundary check found {len(errors)} violation(s):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(
        f"PASS: NSH-43 boundary contract verified across {len(crates)} core/ crates"
        + (" + cargo-tree" if args.cargo_tree else "")
        + (" + vendor-clean" if args.check_vendor_clean else "")
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
