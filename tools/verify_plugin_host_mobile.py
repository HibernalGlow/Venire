#!/usr/bin/env python3
"""检查统一插件宿主的移动端链接。可另查 arm64 APK，不执行设备或签名验收。"""

import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
CRATE = ROOT / "core/venire_plugin_host"
ANDROID = "aarch64-linux-android"
IOS = ("aarch64-apple-ios", "aarch64-apple-ios-sim")
LIB = "libvenire_go_hub.so"
ENTRIES = {"VenireGoHub" + name for name in (
    "Discover", "Start", "BeginRequest", "Request", "Cancel", "Stop", "Shutdown", "Free"
)}


def output(*args, env=None):
    return subprocess.check_output(args, cwd=ROOT, env=env, text=True).strip()


def require(valid, message):
    if not valid:
        raise SystemExit(message)


def ndk_tools():
    ndk = os.getenv("ANDROID_NDK_HOME") or output(
        "bash", "-ec", '. tools/android_env.sh "$PWD/flutter/apps/unified" >/dev/null; echo "$ANDROID_NDK_HOME"'
    )
    require(ndk, "请设置 ANDROID_NDK_HOME，与目标 APK 的 NDK 版本保持一致")
    host = "darwin" if sys.platform == "darwin" else "linux"
    tools = Path(ndk).resolve() / "toolchains/llvm/prebuilt" / (host + "-x86_64") / "bin"
    require((tools / "llvm-readelf").is_file(), f"找不到 NDK 工具 {tools}")
    print(f"NDK {tools}", flush=True)
    return tools


def build(target, tools=None):
    env = os.environ.copy()
    env.setdefault("CARGO_TARGET_DIR", "/Volumes/BOX/rossi-target/venire-plugin-host-mobile")
    for compiler in ("rustc", "rustdoc"):
        env[compiler.upper()] = output("rustup", "which", "--toolchain", "stable", compiler)
    if target == ANDROID:
        cc = str(tools / "aarch64-linux-android24-clang")
        env.update(CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER=cc, CC_aarch64_linux_android=cc,
                   AR_aarch64_linux_android=str(tools / "llvm-ar"), VENIRE_GO_HUB_CC=cc)
    else:
        env.setdefault("IPHONEOS_DEPLOYMENT_TARGET", "14.0" if target.endswith("-sim") else "13.0")
    args = ["rustup", "run", "stable", "cargo", "test", "--lib", "--locked", "--no-run",
            "--manifest-path", str(CRATE / "Cargo.toml"), "--features", "mobile-go-hub",
            "--target", target, "--message-format=json-render-diagnostics"]
    print(" ".join(args), flush=True)
    # Use this invocation's Cargo messages, never the newest file in a shared cache.
    messages = [json.loads(line) for line in output(*args, env=env).splitlines()]
    tests = [m for m in messages if m["reason"] == "compiler-artifact"
             and m["target"]["name"] == CRATE.name and m["executable"]]
    require(len(tests) == 1, f"{target} 需要唯一的宿主测试程序")
    builds = [m for m in messages if m["reason"] == "build-script-executed"
              and m["package_id"] == tests[0]["package_id"] and "go_hub_available" in m["cfgs"]]
    require(len(builds) == 1, f"{target} 未启用 Go Hub")
    return Path(tests[0]["executable"]), Path(builds[0]["out_dir"])


def check_android(tools, rust, hub):
    for path in (rust, hub):
        elf = output(tools / "llvm-readelf", "-W", "-h", "-l", "-d", "--dyn-syms", path)
        require(re.search(r"Machine:\s+AArch64", elf), f"{path} 不是 AArch64")
        if path.suffix == ".so":
            require(re.search(r"Type:\s+DYN\b", elf) and "INTERP" not in elf, f"{path} 不是共享库")
        imports = path == rust
        names = {row.split()[-1] for row in elf.splitlines()
                 if re.search(r"\bFUNC\s+GLOBAL\s+DEFAULT\s+\S+\s+VenireGoHub\w+$", row)
                 and ("UND" in row.split()) == imports}
        require(names == ENTRIES, f"{path} 的 Hub 符号不匹配 {sorted(ENTRIES ^ names)}")
        if imports:
            deps = re.findall(r"\(NEEDED\).*?\[(.*?)\]", elf)
            require([d for d in deps if "venire_go_hub" in d] == [LIB], f"动态依赖错误 {deps}")
            require("libvenire_xsh.so" not in deps, "不得同时链接独立 xsh 和 Go Hub")
        else:
            require(re.findall(r"\(SONAME\).*?\[(.*?)\]", elf) == [LIB], f"{path} SONAME 错误")
            align = [int(row.split()[-1], 16) for row in elf.splitlines()
                     if row.lstrip().startswith("LOAD ")]
            require(align and min(align) >= 16384, f"{path} LOAD 对齐不足 {align}")
    print(f"Android arm64  NEEDED = SONAME = {LIB}，{len(names)} 个入口，Hub 最小 LOAD 对齐 {min(align):#x}")


def check_ios(target, rust, out_dir):
    require((out_dir / "libvenire_go_hub.a").is_file(), f"{target} 缺少 Go 归档")
    platform = "IOSSIMULATOR" if target.endswith("-sim") else "IOS"
    info = output("xcrun", "vtool", "-show-build", rust)
    require(re.search(r"platform\s+" + platform + r"\b", info)
            or (platform == "IOS" and "LC_VERSION_MIN_IPHONEOS" in info), info)
    require(output("xcrun", "lipo", "-archs", rust) == "arm64", f"{rust} 目标架构错误")
    names = {s[1:] for s in output("xcrun", "nm", "-gUj", rust).splitlines()
             if s.startswith("_VenireGoHub")}
    require(names == ENTRIES, f"{target} 静态链接符号不匹配 {sorted(ENTRIES ^ names)}")
    print(f"{platform} arm64  {len(names)} 个 Hub 入口已链接")


def check_apk(tools, apk, rust_lib):
    with zipfile.ZipFile(apk) as archive, tempfile.TemporaryDirectory() as tmp:
        paths = archive.namelist()
        abis = {p.split("/")[1] for p in paths if p.startswith("lib/") and p.endswith(".so")}
        require(abis == {"arm64-v8a"}, f"APK ABI 不符合 arm64 单架构要求 {abis}")
        require(not any(Path(p).name == "libvenire_xsh.so" for p in paths), "APK 包含独立 xsh")
        files = []
        for name in (rust_lib, LIB):
            path = "lib/arm64-v8a/" + name
            require([p for p in paths if Path(p).name == name] == [path], f"APK 缺少或重复打包 {path}")
            files.append(Path(archive.extract(path, tmp)))
        check_android(tools, *files)
        print(f"{apk}  arm64-v8a APK 库与链接检查通过")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--platform", choices=("android", "ios", "all"), default="all")
    parser.add_argument("--apk", type=Path, help="只检查指定 Android arm64 APK，须提供 --rust-lib")
    parser.add_argument("--rust-lib", help="实际链接 Go Hub 的 Rust .so 文件名")
    args = parser.parse_args()
    if args.apk or args.rust_lib:
        if not (args.apk and args.platform != "ios" and args.rust_lib != LIB
                and re.fullmatch(r"lib[\w.-]+\.so", args.rust_lib or "")):
            parser.error("请同时指定 --apk 和 --rust-lib lib<name>.so")
        check_apk(ndk_tools(), args.apk, args.rust_lib)
    else:
        if args.platform != "ios":
            tools = ndk_tools()
            rust, out_dir = build(ANDROID, tools)
            check_android(tools, rust, out_dir / LIB)
        if args.platform != "android":
            for target in IOS:
                check_ios(target, *build(target))
        print("仅完成独立测试程序链接检查，未验证 App 及 APK。")
    print("签名、设备 FRB 调用和运行时压力测试须另行验收。")


if __name__ == "__main__":
    main()
