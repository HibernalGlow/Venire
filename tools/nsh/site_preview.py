"""Bundle the actual workbench TSX against the already linked GPUI host.

Normal UI iterations skip Cargo, the target picker and port allocation.
Only --build-host explicitly refreshes the Rust host after native API changes.
"""
import argparse
import json
import mmap
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

HERE = Path(__file__).resolve().parent
WORKBENCH = HERE.parents[1] / "nsh" / "workbench"
TARGET = Path(os.environ.get("CARGO_TARGET_DIR") or WORKBENCH / "target").resolve()
HOST_NAME = "venire-skwir-gpui-host"
PREVIEW_HOST = TARGET / "site-preview" / "bin" / HOST_NAME
APP_ID = "io.github.hibernalglow.venire.sitepreview"


def build_host():
    # The site shell uses the built-in Quill stub. Keep this binary available
    # even when another task builds the workbench with different Cargo features.
    PREVIEW_HOST.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run([
        "cargo", "+nightly", "build", "--offline", "--locked",
        "--manifest-path", f"hosts/{HOST_NAME}/Cargo.toml",
        "--features", "with-state,with-reader,with-novel", "-j", "2",
        "-Z", "unstable-options", "--artifact-dir", str(PREVIEW_HOST.parent),
    ], cwd=WORKBENCH, env={**os.environ, "CARGO_TARGET_DIR": str(TARGET)})
    if result.returncode:
        sys.exit(result.returncode)


def resolve_host():
    if PREVIEW_HOST.is_file() and os.access(PREVIEW_HOST, os.X_OK):
        return PREVIEW_HOST
    # A workbench build may predate the native facade. Check its registration
    # strings once on fallback without starting or focusing a GUI process.
    fallback = TARGET / "debug" / HOST_NAME
    if fallback.is_file() and os.access(fallback, os.X_OK) and fallback.stat().st_size:
        with fallback.open("rb") as binary, mmap.mmap(binary.fileno(), 0, access=mmap.ACCESS_READ) as data:
            if all(data.find(key) >= 0 for key in (b"scrollChromeCreate", b"engineCreate")):
                return fallback
    sys.exit("缺少兼容的站点宿主，请先执行 task nsh:ui -- --build-host --build-only")


def prepare(project, site):
    project.mkdir(parents=True, exist_ok=True)
    cover = "FeedCardsShowcase_cover_main.png"
    shutil.copyfile(WORKBENCH / cover, project / cover)
    aliases = {"../" + cover: "./" + cover}
    lock = json.loads((WORKBENCH / "nsh.lock").read_text())
    for package in lock["packages"]:
        module = package["module"]
        for name, path in package.get("exports", {}).items():
            source = Path.home() / ".nsh/nshms" / package["dir"] / path
            if not source.is_file():
                sys.exit(f"缺少 {name} 的本地文件 {source}")
            aliases[name] = str(source)
        # Read NSH's declarations without re-running rust-describe. Use the
        # same native registrations as the normal workbench (including M3).
        types = WORKBENCH / ".nsh/types" / (module + ".d.ts")
        if types.is_file():
            exports = re.findall(r"^export declare const (\w+):", types.read_text(), re.M)
        else:
            # A newly registered local module may still be waiting for nsh check.
            # Use only the actual registration names to import it from the host.
            # Keep all method signatures in NSH's generated declarations.
            lib = WORKBENCH / package.get("path", "") / "src/lib.rs"
            exports = re.findall(r"\.module::<(\w+)>\(\)", lib.read_text()) if lib.is_file() else []
        if not exports:
            sys.exit(f"没有找到 {module} 的 NSH 导出，请检查绑定版本")
        replacements = {
            "venire-ptilo-native": ["PtiloBackend", "PtiloArtworkFacade"],
            "venire-breeze-native": ["BreezeFacade"],
        }.get(module, []) if site != "live" else []
        native = [name for name in exports if name not in replacements]
        lines = []
        if native:
            lines.append('import { nativeModule } from "nsh";')
            lines.append(f'export const {{ {", ".join(native)} }} = '
                         f'nativeModule<typeof import("{module}")>("{module}");')
        if replacements:
            lines.append(f'export {{ {", ".join(replacements)} }} from "./samples";')
        (project / f"{module}.ts").write_text("\n".join(lines) + "\n")
        aliases[module] = f"./{module}.ts"
    if site != "live":
        images = [WORKBENCH / "assets" / f"art_{i}.jpg" for i in range(6)]
        for path in images:
            if not path.is_file():
                sys.exit(f"缺少预览图片 {path}")
        samples = os.path.relpath(HERE / "site_samples", project)
        (project / "samples.ts").write_text(
            f'import {{ siteSamples }} from "{samples}";\n'
            f'export const {{ PtiloBackend, PtiloArtworkFacade, BreezeFacade }} = siteSamples('
            f'"{site}", {json.dumps([str(p) for p in images])}, '
            f'{json.dumps([p.as_uri() for p in images])});\n'
        )
        # Reuse the workbench registry with the existing no-Telegram policy.
        aliases["./specialWorkspaces"] = "./sites.ts"
        workspaces = json.dumps(os.path.relpath(WORKBENCH / "src/specialWorkspaces", project))
        (project / "sites.ts").write_text(
            f'import {{ workspaceList as list }} from {workspaces};\n'
            f'export {{ SPECIAL_WORKSPACES, restoredWorkspaceId }} from {workspaces};\n'
            'export const workspaceList = (records: Parameters<typeof list>[0]) => list(records, false);\n'
        )
    manifest = {"name": "Venire Site Preview", "id": APP_ID, "resolve": {"alias": aliases}}
    (project / "nsh.json").write_text(json.dumps(manifest, indent=2) + "\n")
    entry = os.path.relpath(WORKBENCH / "App", project)
    (project / "App.tsx").write_text(f'import "{entry}";\n')


def fresh(project, bundle):
    # NSH records the transitive sources relative to the entry in its map.
    # Save only their paths after building, so a resize skips parsing the map.
    try:
        stamp = (project / "sources.json")
        paths = json.loads(stamp.read_text())
        cutoff = min(bundle.stat().st_mtime_ns, stamp.stat().st_mtime_ns)
        return all((project / name).stat().st_mtime_ns <= cutoff for name in paths)
    except (OSError, ValueError):
        return False


def record_sources(project):
    paths = json.loads((project / "out/bundle.js.map").read_text())["sources"]
    paths.extend(str(p) for p in [
        Path(__file__).resolve(), WORKBENCH / "nsh.lock", WORKBENCH / "nsh.json",
        WORKBENCH / "FeedCardsShowcase_cover_main.png",
        *WORKBENCH.glob(".nsh/types/*.d.ts"), *WORKBENCH.glob("ext/*/src/lib.rs"),
    ])
    (project / "sources.json").write_text(json.dumps(paths))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", choices=["ptilo", "rossi", "live"], default="ptilo")
    parser.add_argument("--size", default="390x844", help="窗口宽x高，例如 820x1180")
    cache = parser.add_mutually_exclusive_group()
    cache.add_argument("--cached", action="store_true", help="即使源码正在变动，也只用上次成功的包")
    cache.add_argument("--force", action="store_true", help="忽略缓存，重新打包 TSX")
    parser.add_argument("--build-only", action="store_true", help="只编译，不启动窗口")
    parser.add_argument("--build-host", action="store_true", help="首次使用或 Rust 接口变化时编译站点宿主")
    args = parser.parse_args()
    if not re.fullmatch(r"[1-9]\d{2,3}x[1-9]\d{2,3}", args.size):
        parser.error("窗口尺寸格式应为 390x844")
    project = TARGET / "site-preview" / args.site
    bundle = project / "out/bundle.nshc"
    if args.cached and not bundle.is_file():
        sys.exit("还没有预览包，请去掉 --cached 先编译一次")
    if args.build_host:
        build_host()
    if args.cached or (not args.force and fresh(project, bundle)):
        print("复用已有 TSX 包")
    else:
        prepare(project, args.site)
        (project / "sources.json").unlink(missing_ok=True)
        result = subprocess.run([os.environ.get("NSH_BIN", "nsh"), "build", "--offline",
                                 "App.tsx", "--out", "out"], cwd=project)
        if result.returncode:
            sys.exit(result.returncode)
        record_sources(project)
    print(f"{args.site} · {args.size} · {bundle}", flush=True)
    if args.build_only:
        return
    host = resolve_host()
    if args.site != "live":
        home = project / "home"
        home.mkdir(exist_ok=True)
        os.environ.update(HOME=str(home), FREYA_HOME=str(home / ".freya"),
                          QUILL_DATA_ROOT=str(home / "quill"))
    else:
        print("实站模式使用工作台的账号、偏好和真实后端。", flush=True)
    os.chdir(WORKBENCH)
    os.execv(host, [str(host), "--bundle", str(bundle), "--window-size", args.size,
                    "--app-id", APP_ID + "." + args.site, "--data-dir", str(project / "data")])


if __name__ == "__main__":
    main()
