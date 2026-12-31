"""Mount the existing build-only BOX image as a browsable APFS volume."""

import fcntl
import os
from pathlib import Path
import plistlib
import subprocess
import sys


def check_volume(image: Path, volume: Path) -> None:
    info = plistlib.loads(subprocess.check_output(["hdiutil", "info", "-plist"]))
    matches = any(
        item.get("image-path") == str(image)
        and any(entry.get("mount-point") == str(volume)
                for entry in item.get("system-entities", []))
        for item in info["images"]
    )
    if not matches:
        raise RuntimeError(f"{volume} 并非从 {image} 挂载，拒绝写入")
    disk = plistlib.loads(subprocess.check_output(["diskutil", "info", "-plist", volume]))
    if (disk.get("MountPoint") != str(volume) or disk.get("FilesystemType") != "apfs"
            or not disk.get("WritableVolume") or not os.access(volume, os.W_OK)):
        raise RuntimeError(f"{volume} 必须是可写的 APFS 卷")


def ensure_mounted(image: Path, volume: Path, git_dir: Path) -> None:
    if not image.parent.is_mount() or not image.is_dir() or image.is_symlink():
        raise RuntimeError(f"找不到 BOX 上的构建映像 {image}")
    if not volume.is_mount():
        # Parallel Task invocations can both arrive before the first mount finishes.
        with (git_dir / "venire-box-mount.lock").open("a") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            if not volume.is_mount():
                if volume.exists() or volume.is_symlink():
                    raise RuntimeError(f"挂载位置已被占用 {volume}")
                subprocess.run(
                    ["diskutil", "image", "attach", "--mountPoint",
                     volume, image], check=True, stdout=subprocess.DEVNULL,
                )
    check_volume(image, volume)


if __name__ == "__main__":
    try:
        ensure_mounted(*(Path(arg) for arg in sys.argv[1:]))
    except (OSError, RuntimeError, subprocess.CalledProcessError, plistlib.InvalidFileException) as exc:
        sys.exit(f"BOX 构建映像不可用，{exc}")
