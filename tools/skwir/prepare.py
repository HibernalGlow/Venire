"""Resolve the Skwir fork for both the embedded view and the standalone app."""
import argparse
import json
import os
from pathlib import Path
import re
import subprocess as sp
import sys
import tempfile

HERE = Path(__file__).resolve().parent
BUILD = HERE.parents[1] / "build/skwir"
LOCK = json.loads((HERE / "fork.lock").read_text())
REPO = "https://github.com/HibernalGlow/skwir.git"
BRANCH = "venire"


def git(root, *args, **kwargs):
    return sp.check_output(["git", "-C", root, *args], text=True, **kwargs).strip()


def source_tree(root):
    """Hash the worktree including new sources without changing the user's index."""
    if not git(root, "status", "--porcelain", "--untracked-files=all"):
        return git(root, "rev-parse", "HEAD^{tree}")
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(os.environ, GIT_INDEX_FILE=str(Path(tmp) / "index"))
        git(root, "read-tree", "HEAD", env=env)
        git(root, "add", "-A", "--", ".", env=env)
        return git(root, "write-tree", env=env)


def validate(root):
    if not (root / ".git").exists() or Path(git(root, "rev-parse", "--show-toplevel")) != root:
        raise ValueError(f"Expected a Skwir Git checkout at {root}")
    for path in ("Cargo.toml", "Cargo.lock", "crates/venire-view/Cargo.toml",
                 "crates/skwir/src/tag_categories.rs", "crates/ptilo-dictionary/src/fuzzy.rs",
                 "vendor/zed/crates/gpui_macos/src/host_frame.rs"):
        if not (root / path).is_file():
            raise ValueError(f"Incomplete {REPO} checkout at {root}: missing {path}")
    origin = git(root, "remote", "get-url", "origin")
    if origin.endswith(".git"):
        origin = origin[:-4]
    if origin not in (REPO[:-4], "git@github.com:HibernalGlow/skwir",
                      "ssh://git@github.com/HibernalGlow/skwir"):
        raise ValueError(f"Expected origin {REPO} at {root}")


def pinned_checkout():
    commit = LOCK["commit"]
    dest = BUILD / ("fork-" + commit)
    if not dest.exists():
        BUILD.mkdir(exist_ok=True, parents=True)
        with tempfile.TemporaryDirectory(dir=BUILD) as tmp:
            root = Path(tmp) / "source"
            sp.run(["git", "clone", "--single-branch", "--branch", BRANCH,
                    "--no-checkout", "--filter=blob:none", REPO, root], check=True)
            git(root, "merge-base", "--is-ancestor", commit, "HEAD")
            git(root, "checkout", "--quiet", "--detach", commit)
            validate(root)
            try:
                root.rename(dest)
            except OSError:
                if not dest.is_dir():
                    raise
    validate(dest)
    if (git(dest, "rev-parse", "HEAD") != commit
            or git(dest, "rev-parse", "HEAD^{tree}") != LOCK["tree"]
            or git(dest, "status", "--porcelain", "--untracked-files=all")):
        raise ValueError(f"Modified fork cache at {dest}. Move it aside or set SKWIR_SOURCE.")
    return dest


def matches_pin(root):
    return git(root, "rev-parse", "HEAD") == LOCK["commit"] and source_tree(root) == LOCK["tree"]


def prepare():
    for key in ("tree", "upstream", "commit"):
        if not re.fullmatch("[0-9a-f]{40}", LOCK.get(key, "")):
            raise ValueError(f"Invalid {key} in fork.lock")
    local = os.environ.get("SKWIR_SOURCE")
    link = BUILD / "local"
    if not local and not os.environ.get("CI") and link.is_symlink():
        local = str(link)
    if not local:
        return pinned_checkout()
    root = Path(local).expanduser().resolve()
    validate(root)
    branch = git(root, "branch", "--show-current")
    if branch != BRANCH and (branch or not matches_pin(root)):
        raise ValueError(f"Use {BRANCH} or the pinned detached checkout at {root}")
    if os.environ.get("CI") and not matches_pin(root):
        raise ValueError("CI requires the pinned Skwir commit and tree")
    return root


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--check", action="store_true", help="Check the locked workspace and source pin")
    group.add_argument("--tree", action="store_true", help="Print the current Git tree ID")
    args = parser.parse_args()
    root = prepare()
    if args.tree:
        print(source_tree(root))
    elif args.check:
        tree = source_tree(root)
        commit = git(root, "rev-parse", "HEAD")
        if tree != LOCK["tree"] or commit != LOCK["commit"]:
            raise ValueError(f"{root} differs from fork.lock. Expected {LOCK['commit']} "
                             f"with tree {LOCK['tree']}, found {commit} with tree {tree}")
        sp.run(["cargo", "tree", "--locked", "--depth", "0",
                "-p", "skwir", "-p", "skwir-macos-view", "-p", "skwir-archive-worker",
                "--manifest-path", root / "Cargo.toml"], stdout=sp.DEVNULL, check=True)
        print(f"OK {REPO} {BRANCH} commit {commit} tree {tree} at {root}")
    else:
        print(root)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, sp.CalledProcessError) as exc:
        sys.exit(f"prepare.py: {exc}")
