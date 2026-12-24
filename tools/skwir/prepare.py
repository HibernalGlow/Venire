"""Materialize a pinned, patched Skwir without touching the user's checkout."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess as sp
import sys
import tempfile

REV = "82bc1a359ce3c3c2abcaf068fa203c01af733bab"
HERE = Path(__file__).resolve().parent
BUILD = HERE.parents[1] / "build" / "skwir"
CARGO = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo"))
SERIES = HERE / "series"
WORKSPACE_PATCH = HERE / "workspace.patch"


def source():
    for repo in [*CARGO.glob("git/db/skwir-*"), BUILD / "upstream.git"]:
        if repo.exists() and sp.run(["git", "-C", repo, "cat-file", "-e", REV + "^{commit}"],
                                    stderr=sp.DEVNULL).returncode == 0:
            return repo
    repo = BUILD / "upstream.git"
    sp.run(["git", "init", "--bare", "-q", repo], check=True)
    sp.run(["git", "-C", repo, "fetch", "--depth=1",
            "https://github.com/skwir-org/skwir.git", REV], check=True)
    return repo


def load_series():
    if not SERIES.is_file():
        raise FileNotFoundError(f"Missing patch series manifest: {SERIES}")
    patches = []
    seen = set()
    for lineno, raw in enumerate(SERIES.read_text(encoding="utf-8").splitlines(), 1):
        name = raw.split("#", 1)[0].strip()
        if not name:
            continue
        if name in seen:
            raise ValueError(f"{SERIES}:{lineno}: duplicate patch entry '{name}'")
        path = HERE / name
        if not path.is_file() or path.suffix != ".patch":
            raise FileNotFoundError(f"{SERIES}:{lineno}: patch file not found '{name}'")
        seen.add(name)
        patches.append(path)
    orphans = sorted(p.name for p in HERE.glob("*.patch") if p.name not in seen)
    if orphans:
        raise ValueError(
            f"Unlisted .patch file(s) not in {SERIES.name}: {', '.join(orphans)}"
        )
    return patches


def split_workspace_patch(text):
    """Split workspace.patch into (cargo_lock_diff, non_lock_diff)."""
    sections = []
    current = []
    for line in text.splitlines(keepends=True):
        if line.startswith("--- a/") and current:
            sections.append("".join(current))
            current = [line]
        else:
            current.append(line)
    if current:
        sections.append("".join(current))
    lock_parts = [s for s in sections if s.startswith("--- a/Cargo.lock\n")]
    other_parts = [s for s in sections if not s.startswith("--- a/Cargo.lock\n")]
    return "".join(lock_parts), "".join(other_parts)


def materialize(tree, patches, *, skip_lock=False):
    ptilo_dict = HERE.parents[1] / "vendor/ptilo/rust/crates/ptilo-dictionary"
    with tempfile.NamedTemporaryFile(dir=tree.parent, suffix=".tar", delete=False) as tar:
        tar_path = Path(tar.name)
    try:
        sp.run(["git", "-C", source(), "archive", "-o", tar_path, REV], check=True)
        sp.run(["tar", "-xf", tar_path, "-C", tree], check=True)
    finally:
        tar_path.unlink(missing_ok=True)
    for patch in patches:
        if skip_lock and patch.resolve() == WORKSPACE_PATCH.resolve():
            _, non_lock = split_workspace_patch(patch.read_text(encoding="utf-8"))
            if non_lock.strip():
                sp.run(["patch", "-s", "-p1", "-F0"], input=non_lock.encode("utf-8"),
                       cwd=tree, check=True)
            continue
        sp.run(["patch", "-s", "-p1", "-F0", "-i", patch], cwd=tree, check=True)
    shutil.copytree(HERE / "view", tree / "crates/venire-view")
    shutil.copytree(ptilo_dict, tree / "crates/ptilo-dictionary")
    shutil.copytree(HERE / "plugins/search_pool", tree / "crates/plugins/search-pool")
    shutil.copy(HERE / "embed.rs", tree / "crates/ui/src")
    for name, platform in [("metal_target", "gpui_apple"), ("host_frame", "gpui_macos")]:
        shutil.copy(HERE / (name + ".rs"), tree / "vendor/zed/crates" / platform / "src")


def prepare():
    BUILD.mkdir(parents=True, exist_ok=True)
    patches = load_series()
    ptilo_dict = HERE.parents[1] / "vendor/ptilo/rust/crates/ptilo-dictionary"
    key = hashlib.sha256(REV.encode())
    key.update(b"series")
    key.update(SERIES.read_bytes())
    for file in sorted(HERE.rglob("*")):
        if file.is_file() and file.suffix in {".rs", ".patch", ".toml", ".py"}:
            key.update(str(file.relative_to(HERE)).encode())
            key.update(file.read_bytes())
    if ptilo_dict.is_dir():
        for file in sorted(ptilo_dict.rglob("*")):
            if file.is_file() and file.suffix in {".rs", ".toml"}:
                key.update(("ptilo-dictionary/" + str(file.relative_to(ptilo_dict))).encode())
                key.update(file.read_bytes())
    dest = BUILD / key.hexdigest()[:18]
    if not dest.exists():
        with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
            tree = Path(tmp) / "source"
            tree.mkdir()
            materialize(tree, patches)
            try:
                tree.rename(dest)
            except OSError:
                if not dest.is_dir():
                    raise
    return dest


def check():
    BUILD.mkdir(parents=True, exist_ok=True)
    patches = load_series()
    with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
        tree = Path(tmp) / "check"
        tree.mkdir()
        materialize(tree, patches)
    print(f"OK: {len(patches)} patches from {SERIES.name} applied cleanly (-F0) on {REV[:12]}")


def refresh_lock():
    BUILD.mkdir(parents=True, exist_ok=True)
    patches = load_series()
    original_patch = WORKSPACE_PATCH.read_text(encoding="utf-8")
    _, non_lock = split_workspace_patch(original_patch)
    if not non_lock.strip():
        raise ValueError(f"{WORKSPACE_PATCH} has no non-Cargo.lock hunks; refusing to overwrite")

    with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
        temp = Path(tmp)
        tree = temp / "refresh"
        tree.mkdir()
        materialize(tree, patches, skip_lock=True)

        orig_lock = temp / "Cargo.lock.orig"
        orig_lock.write_bytes(
            sp.check_output(["git", "-C", source(), "show", f"{REV}:Cargo.lock"])
        )

        # Resolve workspace Cargo.lock via cargo metadata (try offline first).
        cmd = ["cargo", "metadata", "--format-version", "1", "--manifest-path",
               str(tree / "Cargo.toml")]
        res = sp.run([*cmd, "--offline"], cwd=tree, stdout=sp.DEVNULL, stderr=sp.PIPE)
        if res.returncode != 0:
            sp.run(cmd, cwd=tree, stdout=sp.DEVNULL, check=True)

        diff = sp.run(
            ["diff", "-u", "--label", "a/Cargo.lock", "--label", "b/Cargo.lock",
             str(orig_lock), str(tree / "Cargo.lock")],
            capture_output=True, text=True,
        )
        if diff.returncode not in (0, 1):
            raise RuntimeError(f"diff failed ({diff.returncode}): {diff.stderr}")

        updated_patch = diff.stdout + non_lock
        if updated_patch == original_patch:
            print(f"workspace.patch Cargo.lock hunks already up to date ({REV[:12]})")
            return

        WORKSPACE_PATCH.write_text(updated_patch, encoding="utf-8")
        hunks = diff.stdout.count("\n@@ ") + (1 if diff.stdout.startswith("@@ ") else 0)
        print(f"Updated {WORKSPACE_PATCH.relative_to(HERE.parents[1])} "
              f"({hunks} Cargo.lock hunk(s) refreshed against {REV[:12]})")


def main():
    parser = argparse.ArgumentParser(
        description="Materialize or maintain the pinned downstream Skwir source tree."
    )
    group = parser.add_mutually_exclusive_group()
    group.add_argument(
        "--check",
        action="store_true",
        help="Validate tools/skwir/series and verify all patches apply with -F0.",
    )
    group.add_argument(
        "--refresh-lock",
        action="store_true",
        help="Regenerate Cargo.lock hunks in tools/skwir/workspace.patch against upstream REV.",
    )
    args = parser.parse_args()
    if args.check:
        check()
    elif args.refresh_lock:
        refresh_lock()
    else:
        print(prepare())


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"prepare.py error: {exc}", file=sys.stderr)
        sys.exit(1)
