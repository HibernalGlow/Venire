#!/usr/bin/env python3
"""Offline, guarded macOS Freya cutover (ADR-0023 `.freya/projects/<domain>/`). Defaults to a read-only assessment."""
import argparse
import contextlib
try:
    import fcntl
except ImportError:  # Windows: dry-run only; maintenance() is unreachable there
    fcntl = None
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import sqlite3
import stat
import subprocess
import sys
import tempfile
import uuid


class Unsafe(RuntimeError):
    pass


PTILO = {"ptilo_room.db": "room-v1", "ptilo_rust.db": "rust-v1"}
ROSSI_DB = "db/breeze_db.sqlite3"
TARGET_ROSSI_DB = "database/breeze_db.sqlite3"
BACKUP_MANIFEST = ".freya-manifest.json"
MANIFEST_NAME = "manifest.json"
ACTIVE_MODES = {"rossi": {"rossi-v1"}, "ptilo": {"room-v1", "dual-v1"}}
ROSSI_ROOTS = ("com.hibernalglow.rossi", "com.hibernalglow.venire", "dev.venire.venireUnified")
SCHEMA_VERSIONS = {"rossi": 5, "ptilo": 14}
DATA_VERSIONS = {"rossi": 2, "ptilo": 2}


def lexical(path):
    return path.exists() or path.is_symlink()


def sha(path):
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def inventory(src, domain):
    if src.is_symlink() or not src.is_dir():
        raise Unsafe(f"不是普通目录: {src}")
    result = {}

    def visit(path):
        key = path.relative_to(src).as_posix()
        if domain == "rossi" and key.split("/")[0] not in ("db", "files", "zephyr"):
            return
        if (path.name.endswith(("-shm", ".lck", ".lock", ".log")) or
                key in {"db/breeze_db/lock.mdb", "files/mt_bench_models",
                        "image_cache", "cache", "crash-reports"}):
            return
        mode = path.lstat().st_mode
        if stat.S_ISDIR(mode):
            for child in sorted(path.iterdir()):
                visit(child)
        elif stat.S_ISREG(mode):
            result[key] = sha(path)
        else:
            raise Unsafe(f"不自动迁移链接或特殊文件: {path}")

    for entry in sorted(src.iterdir()):
        visit(entry)
    return result


def to_project_rel(domain, src_key):
    if domain == "rossi":
        if src_key.startswith("db/"):
            return "database/" + src_key[len("db/"):]
        if src_key.startswith("files/downloads/"):
            return "downloads/" + src_key[len("files/downloads/"):]
        if src_key.startswith("files/super_resolution/"):
            return "models/super_resolution/" + src_key[len("files/super_resolution/"):]
        if src_key.startswith("files/plugin_bytecode/"):
            return "plugins/bytecode/" + src_key[len("files/plugin_bytecode/"):]
        if src_key.startswith("files/"):
            return "library/" + src_key[len("files/"):]
        if src_key.startswith("zephyr/"):
            return "config/zephyr/" + src_key[len("zephyr/"):]
        return src_key

    base_name = src_key
    for suffix in ("-wal", "-shm", "-journal"):
        if src_key.endswith(suffix):
            base_name = src_key[:-len(suffix)]
            break
    if base_name in PTILO:
        return f"database/{src_key}"
    top = src_key.split("/", 1)[0]
    if top in ("downloads", "plugins", "models"):
        return src_key
    if top in ("community", "snapshots", "shaft-feed-cache"):
        return f"library/{src_key}"
    return f"config/{src_key}"


def strategy(domain, files):
    if domain == "rossi":
        if ROSSI_DB not in files:
            raise Unsafe("找不到 Rossi SQLite 主库；旧 ObjectBox 走显式导入")
        return "rossi-v1"
    candidates = set(files).intersection(PTILO)
    if not candidates or ({"ptilo.db", "ptilo_desktop.db"} & files.keys()):
        raise Unsafe("Ptilo 存在多库或无法辨别唯一权威库；不自动合并或换引擎")
    if candidates == set(PTILO):
        # Room 与 Rust 各管各的表，同时迁移，不合并。
        return "dual-v1"
    mode = PTILO[candidates.pop()]
    if mode != "room-v1":
        raise Unsafe("当前 CMP 仍需要 Room；未通过 Rust 单库启动验证，不自动切换")
    return mode


def active_open_files(path):
    result = subprocess.run(["/usr/sbin/lsof", "-nP", "-t", "+D", str(path)],
                            capture_output=True, text=True, timeout=30)
    if result.stdout.strip() or result.stderr.strip() or result.returncode != 1:
        raise Unsafe(f"无法确认目录未被使用: {path} ({result.stdout.strip() or result.stderr.strip()})")


def dirs(*paths):
    for path in paths:
        if path.is_symlink():
            raise Unsafe(f"目录不能是符号链接: {path}")
        path.mkdir(mode=0o700, parents=False, exist_ok=True)


def fsync(path):
    with contextlib.ExitStack() as stack:
        fd = os.open(path, os.O_RDONLY)
        stack.callback(os.close, fd)
        os.fsync(fd)


def sync_tree(path):
    for root, _, files in os.walk(path, topdown=False):
        for name in files:
            fsync(Path(root) / name)
        fsync(root)


def verify_databases(stage):
    for path in stage.rglob("*"):
        if not path.is_file() or path.suffix not in {".db", ".sqlite", ".sqlite3"}:
            continue
        with path.open("rb") as stream:
            if stream.read(16) != b"SQLite format 3\0":
                raise Unsafe(f"未识别的 SQLite 文件: {path.name}")
        with contextlib.closing(sqlite3.connect(path, timeout=0)) as db:
            if db.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
                raise Unsafe(f"SQLite 完整性失败: {path.name}")
            if db.execute("PRAGMA wal_checkpoint(TRUNCATE)").fetchone()[0] != 0:
                raise Unsafe(f"SQLite WAL 无法封存: {path.name}")


def rebase_rossi_downloads(stage, src, target):
    """Repoint only downloads copied from this source into `.freya/projects/rossi/downloads/`.

    Breeze downloads (ADR-0019/ADR-0023) stay read-only references in place: never
    copied, rebased or covered by backup/rollback. Any other path is refused.
    """
    old_root = src / "files/downloads"
    relative_root = Path("downloads")
    with contextlib.closing(sqlite3.connect(stage / TARGET_ROSSI_DB)) as db, db:
        tables = {name for name, in db.execute("SELECT name FROM sqlite_schema WHERE type='table'")}
        for table in sorted({"DownloadTask", "BikaComicDownload", "JmDownload"} & tables):
            if db.execute(f'SELECT 1 FROM "{table}" LIMIT 1').fetchone() is not None:
                raise Unsafe(f"{table} 有旧任务或下载记录，先对账，不自动激活")
        if "UnifiedComicDownload" not in tables:
            return
        rebased = []
        for record_id, stored in db.execute(
            "SELECT id,storageRoot FROM UnifiedComicDownload WHERE NOT deleted"
        ):
            path = Path(stored)
            # Breeze downloads stay read-only references in place; never copied or rebased.
            if path.is_absolute() and path.is_relative_to(src.parent / "com.zephyr.breeze/files/downloads"):
                continue
            if not path.is_absolute() or ".." in path.parts or not path.is_relative_to(old_root):
                raise Unsafe("下载指向未确认的旧目录（可能为 Breeze 或外部路径），不自动激活")
            suffix = path.relative_to(old_root)
            parts = suffix.parts
            if not ((len(parts) == 2 and parts[1] != "original") or
                    (len(parts) == 3 and parts[1] == "original")):
                raise Unsafe("下载目录不是已知的单本漫画布局，不自动激活")
            relative = relative_root / suffix
            if not (stage / relative).is_dir():
                raise Unsafe("下载记录对应目录缺失，未激活")
            rebased.append((str(target / relative), record_id))
        db.executemany("UPDATE UnifiedComicDownload SET storageRoot=? WHERE id=?", rebased)


def copy_manifest(src_root, dst_root, files, rel_fn=lambda k: k):
    for name, expected in files.items():
        target = dst_root / rel_fn(name)
        target.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
        shutil.copyfile(src_root / name, target, follow_symlinks=False)
        if target.is_symlink() or sha(target) != expected:
            raise Unsafe(f"文件在复制期间发生变化: {name}")
        target.chmod(0o600)


APPLY_PLATFORMS = {"darwin"}  # ADR-0023 离线脚本切换当前仅在 macOS 放行；其他平台由 Rust Core 在应用内执行


def roots(home, platform=None, environ=None):
    """按 ADR-0023 返回 (legacy Application Support 父目录, `.freya` 共享根)。"""
    platform = platform or sys.platform
    environ = os.environ if environ is None else environ
    if platform == "darwin":
        support = home / "Library/Application Support"
        return support, home / ".freya"
    if platform == "win32":
        profile = environ.get("USERPROFILE", "")
        if not profile or not Path(profile).is_absolute():
            raise Unsafe("USERPROFILE 未设置或不是绝对路径")
        profile_path = Path(profile)
        return profile_path, profile_path / ".freya"
    if platform.startswith("linux"):
        xdg = environ.get("XDG_DATA_HOME", "")
        support = Path(xdg) if xdg and Path(xdg).is_absolute() else home / ".local/share"
        return support, home / ".freya"
    raise Unsafe(f"未接线的平台: {platform}")


def legacy_candidates(home, domain, platform=None):
    if domain == "ptilo":
        return [home / ".ptilo"]
    platform = platform or sys.platform
    if platform != "darwin":
        raise Unsafe("该平台的 Rossi 旧数据来源尚未接线")
    support, _ = roots(home, platform)
    return [support / name for name in ROSSI_ROOTS]


def legacy_inventory(home, domain, quiet):
    choices = {}
    for src in legacy_candidates(home, domain):
        if lexical(src):
            if src.is_symlink() or not src.is_dir():
                raise Unsafe(f"不支持的来源: {src}")
            quiet(src)
            files = inventory(src, domain)
            quiet(src)
            if files:
                choices[src] = files
    return choices


def select(home, domain, quiet=active_open_files):
    choices = legacy_inventory(home, domain, quiet)
    if not choices:
        raise Unsafe("没有可迁移的旧数据；未创建空库")
    src, files = next(iter(choices.items()))
    if any(other != files for other in choices.values()):
        raise Unsafe("检测到独立版与内嵌版数据分叉；请先对账，不自动选边")
    mode = strategy(domain, files)
    if domain == "ptilo" and mode == "room-v1":
        config = src / "rust_bridge_config.properties"
        if "rust_bridge_config.properties" in files:
            for line in config.read_text(encoding="iso-8859-1").splitlines():
                key, _, value = line.partition("=")
                if key.strip() == "strictRustNoFallback" and value.strip().lower() == "true":
                    raise Unsafe("Ptilo 启用了 Rust 严格模式；Room 兼容桥不能接管")
        if os.environ.get("PTILO_RUST_STRICT", "").strip().lower() in {"true", "1", "yes", "on"}:
            raise Unsafe("PTILO_RUST_STRICT 已启用；Room 兼容桥不能接管")
    return src, files, mode, tuple(choices)


def load_manifest(root):
    path = root / MANIFEST_NAME
    if not lexical(path):
        return {"product": "Freya", "data_layout_version": 1, "projects": {}}
    if path.is_symlink() or not path.is_file():
        raise Unsafe("manifest.json 异常")
    data = json.loads(path.read_text(encoding="utf-8"))
    if (not isinstance(data, dict) or data.get("product") != "Freya" or
            not isinstance(data.get("projects", {}), dict)):
        raise Unsafe("manifest.json 格式无效")
    data.setdefault("data_layout_version", 1)
    data.setdefault("projects", {})
    return data


def save_manifest_atomic(root, manifest):
    tmp_path = root / f".{MANIFEST_NAME}.{uuid.uuid4().hex}.tmp"
    with tmp_path.open("x", encoding="utf-8") as handle:
        handle.write(json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=True) + "\n")
    tmp_path.chmod(0o600)
    fsync(tmp_path)
    tmp_path.replace(root / MANIFEST_NAME)
    fsync(root)


@contextlib.contextmanager
def maintenance(home):
    support, root = roots(home)
    dirs(
        support,
        root,
        root / "system",
        root / "system/locks",
        root / "system/migrations",
        root / "system/registry",
        root / "shared",
        root / "shared/models",
        root / "shared/metadata",
        root / "shared/dictionaries",
        root / "shared/resources",
        root / "projects",
        root / "cache",
        root / "logs",
    )
    lock_path = root / "system/locks/.migration.lock"
    with os.fdopen(os.open(lock_path, os.O_CREAT | os.O_NOFOLLOW | os.O_RDWR, 0o600), "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        barrier = root / "system/locks/maintenance"
        try:
            with barrier.open("x", encoding="utf-8") as handle:
                handle.write(f"{os.getpid()}\n")
        except FileExistsError as error:
            raise Unsafe("已有维护标记；异常退出时须人工核对后解除") from error
        try:
            yield root
        finally:
            barrier.unlink()


def migrate(home, domain, quiet=active_open_files, bridge=None):
    with maintenance(home) as root:
        manifest_data = load_manifest(root)
        project_entry = manifest_data["projects"].get(domain)
        target = root / "projects" / domain
        migrations_dir = root / "system/migrations"
        receipt = migrations_dir / f"{domain}.cutover"
        if isinstance(project_entry, dict) and project_entry.get("status") == "active":
            if target.is_symlink() or not target.is_dir():
                raise Unsafe("激活标记或目标目录异常；请检查，不自动重建")
            return "已经激活；未重复迁移"
        if lexical(target):
            raise Unsafe(f"目标已存在，可能是未发布迁移或回退后的数据；不覆盖: {target}")
        if lexical(receipt):
            raise Unsafe("切换回执已存在，请先核对备份；不覆盖")
        src, files, mode, origins = select(home, domain, quiet)
        disk_bytes = sum((src / name).stat().st_size for name in files)
        if shutil.disk_usage(root).free < 3 * disk_bytes:
            raise Unsafe("空间不足，不能同时保留备份与校验副本")
        backups = migrations_dir / "backups"
        dirs(backups)
        token = f"{domain}-{uuid.uuid4().hex}"
        backup = backups / token
        with tempfile.TemporaryDirectory(prefix=".freya-", dir=migrations_dir) as tmp:
            work = Path(tmp)
            sealed = work / "backup"
            stage = work / "data"
            dirs(sealed, stage)
            copy_manifest(src, sealed, files)
            copy_manifest(sealed, stage, files, lambda k: to_project_rel(domain, k))
            verify_databases(stage)
            if domain == "rossi":
                rebase_rossi_downloads(stage, src, target)
                verify_databases(stage)
            backup_meta = sealed / BACKUP_MANIFEST
            with backup_meta.open("x", encoding="utf-8") as handle:
                handle.write(json.dumps({
                    "source": str(src),
                    "mode": mode,
                    "sha256": files,
                    "origins": [str(origin) for origin in origins],
                }, indent=2) + "\n")
            backup_meta.chmod(0o600)
            sync_tree(sealed)
            sync_tree(stage)
            if select(home, domain, quiet) != (src, files, mode, origins):
                raise Unsafe("迁移期间候选或内容发生变化；未激活")
            receipt_stage = work / "cutover"
            receipt_stage.write_text(token + "\n", encoding="utf-8")
            receipt_stage.chmod(0o600)
            fsync(receipt_stage)
            if any(map(lexical, (target, receipt))):
                raise Unsafe("目标在校验期间出现；未发布")
            sealed.rename(backup)
            fsync(backups)
            stage.rename(target)
            fsync(target.parent)
            if domain == "ptilo" and bridge is not None:
                bridge_marker = work / "bridge"
                bridge_marker.write_text(str(bridge.resolve()) + "\n", encoding="utf-8")
                fsync(bridge_marker)
                bridge_marker.rename(root / "system/registry/ptilo.bridge")
            receipt_stage.rename(receipt)
            fsync(migrations_dir)
            manifest_data["projects"][domain] = {
                "schema_version": SCHEMA_VERSIONS[domain],
                "data_version": DATA_VERSIONS[domain],
                "status": "active",
                "mode": mode,
                "migrated_from": str(src),
                "cutover_token": token,
            }
            save_manifest_atomic(root, manifest_data)
        return f"已激活 {target}；备份: {backup}；旧目录未改: {src}"


def validate_rollback(home, root, domain, project_entry, quiet):
    migrations_dir = root / "system/migrations"
    receipt = migrations_dir / f"{domain}.cutover"
    if receipt.is_symlink() or not receipt.is_file():
        raise Unsafe("缺少原始切换回执；请人工核对备份和原目录，不自动回退")
    token = receipt.read_text(encoding="utf-8").strip()
    if not re.fullmatch(rf"{domain}-[0-9a-f]{{32}}", token):
        raise Unsafe("切换回执无效；不自动回退")
    backups = migrations_dir / "backups"
    backup = backups / token
    manifest = backup / BACKUP_MANIFEST
    if (backups.is_symlink() or backup.is_symlink() or
            manifest.is_symlink() or not manifest.is_file()):
        raise Unsafe("找不到切换对应的独立备份；不自动回退")
    quiet(backup)
    try:
        saved = json.loads(manifest.read_text(encoding="utf-8"))
        mode, recorded, source, files = (saved[key] for key in ("mode", "origins", "source", "sha256"))
    except (ValueError, KeyError, TypeError) as error:
        raise Unsafe("备份清单缺失或无效；不自动回退") from error
    allowed = {str(path) for path in legacy_candidates(home, domain)}
    if (not isinstance(recorded, list) or not recorded or
            any(not isinstance(path, str) or path not in allowed for path in recorded) or
            len(recorded) != len(set(recorded)) or source not in recorded or
            mode not in ACTIVE_MODES[domain] or project_entry.get("mode") != mode or
            not isinstance(files, dict) or not files):
        raise Unsafe("备份清单来源或布局不符；不自动回退")
    backed_up = inventory(backup, domain)
    backed_up.pop(BACKUP_MANIFEST, None)
    quiet(backup)
    if backed_up != files:
        raise Unsafe("备份与切换清单不符；不自动回退")
    current = legacy_inventory(home, domain, quiet)
    if {str(path): entries for path, entries in current.items()} != dict.fromkeys(recorded, files):
        raise Unsafe("原目录缺失、变化或出现新来源；不自动回退")


def rollback(home, domain, quiet=active_open_files):
    with maintenance(home) as root:
        manifest_data = load_manifest(root)
        project_entry = manifest_data["projects"].get(domain)
        target = root / "projects" / domain
        if (not isinstance(project_entry, dict) or project_entry.get("status") != "active" or
                not target.is_dir() or target.is_symlink()):
            raise Unsafe("没有可回退的激活实例")
        quiet(target)
        validate_rollback(home, root, domain, project_entry, quiet)
        quiet(target)
        project_entry["status"] = "rolled_back"
        manifest_data["projects"][domain] = project_entry
        save_manifest_atomic(root, manifest_data)
        return f"已停用 Freya 路由。切换后的数据仍在 {target}；不会反向覆盖旧库。"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("domain", choices=("rossi", "ptilo"))
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--apply", action="store_true", help="只在应用与后台任务均退出后执行")
    action.add_argument("--rollback", action="store_true", help="应用均退出后切回保留的旧路径")
    args = parser.parse_args()
    if sys.platform not in APPLY_PLATFORMS and (args.apply or args.rollback):
        parser.exit(2, "ADR-0023 离线脚本当前仅在 macOS 放行；其他平台由 Rust Core 在应用内执行。\n")
    try:
        if args.apply:
            bridge = None
            if args.domain == "ptilo":
                bridge = (Path(__file__).resolve().parents[2] / "core_jvm/ptilo_bridge/build/install"
                          / "ptilo-bridge-daemon-freya-v1/bin/ptilo-bridge-daemon-freya-v1")
                if not bridge.is_file() or not os.access(bridge, os.X_OK):
                    raise Unsafe("先构建 freya-v1 Ptilo Room 兼容桥，再激活 Ptilo")
            print(migrate(Path.home(), args.domain, bridge=bridge))
        elif args.rollback:
            print(rollback(Path.home(), args.domain))
        else:
            src, files, mode, _ = select(Path.home(), args.domain)
            print(f"候选 {src}；{len(files)} 个文件；{mode}；未写入")
    except (Unsafe, OSError, sqlite3.Error, subprocess.SubprocessError) as error:
        parser.exit(1, f"停止: {error}\n")


if __name__ == "__main__":
    main()
