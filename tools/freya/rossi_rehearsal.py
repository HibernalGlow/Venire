#!/usr/bin/env python3
"""Rehearse a Rossi SQLite union in a scratch directory; never activate it."""
import argparse
from collections import Counter
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile
import time

from migrate import ROSSI_DB, Unsafe, lexical, roots

# Only tables reviewed for stable keys independent of their local integer IDs.
KEYED = (
    "UnifiedComicFavorite", "UnifiedComicHistory", "UnifiedComicDownload",
    "ComicFolder", "ComicLink", "ComicFollow", "ComicReadPreference",
    "SearchBookmark", "ComicReadChapter", "ComicChapterReadMark",
)


def ident(name):
    return '"' + name.replace('"', '""') + '"'


def snapshot(source, target):
    if source.is_symlink() or not source.is_file():
        raise Unsafe(f"不是普通数据库文件: {source}")
    # Read the committed view, including the WAL. Never use immutable=1 on a live DB.
    deadline = time.monotonic() + 30

    def progress(_status, _remaining, _total):
        if time.monotonic() > deadline:
            raise Unsafe("SQLite 快照超时，请退出应用后重试")

    with closing(sqlite3.connect(source.as_uri() + "?mode=ro", uri=True, timeout=1)) as db:
        with closing(sqlite3.connect(target)) as copy:
            db.backup(copy, pages=256, sleep=0.05, progress=progress)
            copy.execute("PRAGMA journal_mode=DELETE")
            verify(copy)


def verify(db):
    if list(map(tuple, db.execute("PRAGMA integrity_check"))) != [("ok",)]:
        raise Unsafe("SQLite 完整性校验失败")
    if db.execute("PRAGMA foreign_key_check").fetchone() is not None:
        raise Unsafe("SQLite 外键校验失败")


def schema(db):
    objects = list(map(tuple, db.execute(
        "SELECT type,name,sql FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY 1,2"
    )))
    if any(kind not in {"table", "index"} for kind, _, _ in objects):
        raise Unsafe("发现未审查的数据库对象，不生成合并副本")
    return db.execute("PRAGMA user_version").fetchone()[0], objects


def keyed_rows(db, table):
    indexed = {}
    for row in db.execute(f"SELECT * FROM {ident(table)}"):
        key = row["uniqueKey"]
        if not isinstance(key, str) or not key or key in indexed:
            raise Unsafe(f"无效或重复业务键: {table}")
        if table == "UnifiedComicDownload" and key != f'{row["source"]}:{row["comicId"]}':
            raise Unsafe("下载记录的业务键与图源或作品 ID 不一致")
        indexed[key] = dict(row)
    return indexed


def merge_keyed(table, base, incoming):
    left, right = keyed_rows(base, table), keyed_rows(incoming, table)
    columns = Counter()
    conflicts = 0
    for key in left.keys() & right.keys():
        changed = [column for column in left[key] if column != "id" and
                   left[key][column] != right[key][column]]
        conflicts += bool(changed)
        columns.update(changed)
    ids = {row["id"]: key for key, row in left.items()}
    collisions = sum(row["id"] in ids and ids[row["id"]] != key
                     for key, row in right.items())
    added = right.keys() - left.keys()
    for key in sorted(added):
        row = right[key].copy()
        del row["id"]
        names = ",".join(map(ident, row))
        placeholders = ",".join("?" for _ in row)
        base.execute(f"INSERT INTO {ident(table)} ({names}) VALUES ({placeholders})",
                     tuple(row.values()))
    merged = keyed_rows(base, table)
    if merged.keys() != left.keys() | right.keys() or any(
        any(merged[key][column] != value for column, value in row.items() if column != "id")
        for key, row in (left | {key: right[key] for key in added}).items()
    ):
        raise Unsafe(f"合并副本未保留预期记录: {table}")
    return {
        "venire": len(left), "rossi": len(right), "scratch_union": len(merged),
        "only_venire": len(left.keys() - right.keys()), "only_rossi": len(added),
        "id_collisions": collisions, "same_key_differences": conflicts,
        "differing_columns": dict(columns),
    }


def dangling_links(db):
    return {tuple(row) for row in db.execute('''
        SELECT l.uniqueKey, l.typeData FROM ComicLink l
        WHERE l.deletedAt IS NULL AND (
            (l.folderSyncId IS NOT NULL AND NOT EXISTS (
                SELECT 1 FROM ComicFolder f WHERE f.syncId = l.folderSyncId
                AND f.typeData = l.typeData AND f.deletedAt IS NULL
            )) OR (l.typeData = 'download' AND NOT EXISTS (
                SELECT 1 FROM UnifiedComicDownload d WHERE NOT d.deleted
                AND d.uniqueKey = l.comicUniqueKey
            )) OR (l.typeData = 'favorite' AND NOT EXISTS (
                SELECT 1 FROM UnifiedComicFavorite d WHERE NOT d.deleted
                AND d.uniqueKey = l.comicUniqueKey
            ))
        )
    ''')}


def download_paths(db, support):
    # Only classify stored paths. Existence does not attest that all pages exist,
    # nor does a Breeze path confer write or deletion rights on Rossi.
    counts = Counter()
    groups = {
        "rossi_managed": "com.hibernalglow.rossi",
        "venire_managed": "com.hibernalglow.venire",
        "unified_managed": "dev.venire.venireUnified",
        "breeze_read_only": "com.zephyr.breeze",
    }
    for path, in db.execute("SELECT storageRoot FROM UnifiedComicDownload WHERE NOT deleted"):
        path = Path(path)
        if not path.is_absolute() or ".." in path.parts:
            counts["invalid_or_relative"] += 1
            continue
        scope = "external"
        for name, app in groups.items():
            root = support / app / "files/downloads"
            if path == root or root in path.parents:
                scope = name
                break
        counts[f'{scope}: {"directory_found" if path.is_dir() else "directory_missing"}'] += 1
    return dict(counts)


def table_row_differences(left, right, tables):
    differences = {}
    for name in sorted(tables):
        query = f"SELECT * FROM {ident(name)}"
        a = Counter(map(tuple, left.execute(query)))
        b = Counter(map(tuple, right.execute(query)))
        if a != b:
            differences[name] = {"venire_only": sum((a - b).values()),
                                 "rossi_only": sum((b - a).values())}
    return differences


def audit_settings(support, scratch):
    copies = {}
    for app in ("venire", "rossi"):
        source = support / f"com.hibernalglow.{app}/db/settings.db"
        if lexical(source):
            copy = scratch / f"{app}-settings.sqlite3"
            snapshot(source, copy)
            copies[app] = copy
    if len(copies) != 2:
        return {"present": list(copies), "comparison": "not_both_present"}
    with closing(sqlite3.connect(copies["venire"])) as left:
        with closing(sqlite3.connect(copies["rossi"])) as right:
            before = schema(left)
            if before != schema(right):
                return {"comparison": "schema_mismatch"}
            _, objects = before
            counts = table_row_differences(left, right,
                                           (name for kind, name, _ in objects if kind == "table"))
            return {"comparison": "different" if counts else "identical_rows", "tables": counts}


def rehearse(support, scratch):
    for app, name in (("rossi", "rossi.sqlite3"), ("venire", "venire.sqlite3")):
        snapshot(support / f"com.hibernalglow.{app}" / ROSSI_DB, scratch / name)
    candidate = scratch / "candidate.sqlite3"
    snapshot(scratch / "venire.sqlite3", candidate)
    with closing(sqlite3.connect(scratch / "rossi.sqlite3")) as right:
        with closing(sqlite3.connect(candidate)) as base:
            base.row_factory = right.row_factory = sqlite3.Row
            version, objects = schema(base)
            if schema(right) != (version, objects) or version != 4:
                raise Unsafe("仅支持两份相同的 Rossi v4 schema")
            tables = {name for kind, name, _ in objects if kind == "table"}
            if not tables.issuperset(KEYED):
                raise Unsafe("缺少已审查的业务表")
            unchanged = table_row_differences(base, right, tables - set(KEYED))
            preexisting = dangling_links(base) | dangling_links(right)
            base.execute("PRAGMA foreign_keys=ON")
            with base:
                results = {table: merge_keyed(table, base, right) for table in KEYED}
                verify(base)
                dangling = dangling_links(base)
                if dangling - preexisting:
                    raise Unsafe("合并副本出现新的悬空书架链接")
                return {
                    "mode": "disposable rehearsal; no activation",
                    "tables": results, "other_main_db_differences_not_merged": unchanged,
                    "legacy_settings_db_not_merged": audit_settings(support, scratch),
                    "preexisting_dangling_links_in_union": len(dangling),
                    "downloads": download_paths(base, support),
                }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.parse_args()
    try:
        with tempfile.TemporaryDirectory(prefix="freya-rossi-rehearsal-") as tmp:
            report = rehearse(roots(Path.home())[0], Path(tmp))
            print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
    except (Unsafe, OSError, sqlite3.Error) as error:
        parser.exit(1, f"停止: {error}\n")


if __name__ == "__main__":
    main()
