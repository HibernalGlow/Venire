"""Resolve and verify the Venire-built Ptilo APK, independently of vendor defaults."""
import argparse
import os
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]


def version_code(version):
    if not re.fullmatch(r"[1-9][0-9]*\.(?:0|[1-9][0-9]?)\.(?:0|[1-9][0-9]?)", version):
        raise ValueError(f"Expected major >= 1 and minor/patch in 0..99, got {version!r}")
    major, minor, patch = map(int, version.split("."))
    code = major * 10000 + minor * 100 + patch
    if code > 2100000000:
        raise ValueError(f"versionCode too large: {code}")
    return code


def verify_apk(apk, version, code):
    tools = Path(os.environ["ANDROID_HOME"]) / "build-tools"
    aapt = max((p for p in tools.glob("*/aapt2") if re.fullmatch(r"\d+\.\d+\.\d+", p.parent.name)),
               key=lambda p: tuple(map(int, p.parent.name.split("."))), default=None)
    if not aapt:
        raise ValueError(f"Missing aapt2 in {tools}")
    output = subprocess.check_output([aapt, "dump", "badging", apk], text=True)
    package = next((line for line in output.splitlines() if line.startswith("package:")), "")
    if f"versionCode='{code}'" not in package or f"versionName='{version}'" not in package:
        raise ValueError(f"Expected Ptilo {version}+{code}, got {package}")
    print(package)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apk", type=Path)
    args = parser.parse_args()
    version = (ROOT / "flutter/apps/unified/version.txt").read_text().strip()
    code = version_code(version)
    if args.apk:
        verify_apk(args.apk, version, code)
    else:
        print(f"{version}+{code}")


if __name__ == "__main__":
    main()
