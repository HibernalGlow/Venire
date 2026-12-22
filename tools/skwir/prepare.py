"""Materialize a pinned, patched Skwir without touching the user's checkout."""
import hashlib
import os
from pathlib import Path
import shutil
import subprocess as sp
import tempfile

REV = "82bc1a359ce3c3c2abcaf068fa203c01af733bab"
HERE = Path(__file__).resolve().parent
BUILD = HERE.parents[1] / "build" / "skwir"
CARGO = Path(os.environ.get("CARGO_HOME", Path.home() / ".cargo"))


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


def prepare():
    BUILD.mkdir(parents=True, exist_ok=True)
    key = hashlib.sha256(REV.encode())
    for file in sorted(HERE.rglob("*")):
        if file.is_file() and file.suffix in {".rs", ".patch", ".toml", ".py"}:
            key.update(str(file.relative_to(HERE)).encode())
            key.update(file.read_bytes())
    dest = BUILD / key.hexdigest()[:18]
    if not dest.exists():
        with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
            temp = Path(tmp)
            tree = temp / "source"
            tree.mkdir()
            sp.run(["git", "-C", source(), "archive", "-o", temp / "source.tar", REV], check=True)
            sp.run(["tar", "-xf", temp / "source.tar", "-C", tree], check=True)
            for patch in sorted(HERE.glob("*.patch")):
                sp.run(["patch", "-s", "-p1", "-F0", "-i", patch], cwd=tree, check=True)
            shutil.copytree(HERE / "view", tree / "crates/venire-view")
            shutil.copy(HERE / "embed.rs", tree / "crates/ui/src")
            for name, platform in [("metal_target", "gpui_apple"), ("host_frame", "gpui_macos")]:
                shutil.copy(HERE / (name + ".rs"), tree / "vendor/zed/crates" / platform / "src")
            try:
                tree.rename(dest)
            except OSError:
                if not dest.is_dir():
                    raise
    return dest


if __name__ == "__main__":
    print(prepare())
