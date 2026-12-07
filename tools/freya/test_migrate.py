import json
import shutil
import sqlite3
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from migrate import Unsafe, active_open_files, migrate, rollback, roots, select


def db_at(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path)) as db, db:
        db.execute("CREATE TABLE history (page INTEGER)")
        db.execute("INSERT INTO history VALUES (?)", (value,))


def page(path):
    with closing(sqlite3.connect(path)) as db, db:
        return db.execute("SELECT page FROM history").fetchone()[0]


def manifest_entry(freya_root, domain):
    data = json.loads((freya_root / "manifest.json").read_text(encoding="utf-8"))
    return data, data["projects"].get(domain)


class MigrationTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)
        self.support, self.freya = roots(self.home)
        self.support.mkdir(parents=True)
        self.rossi = self.support / "com.hibernalglow.rossi"
        self.no_open_files = lambda _: None

    def test_safe_rossi_cutover_and_rollback_keeps_both_generations(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 30)
        models = self.rossi / "files/mt_bench_models"
        models.mkdir(parents=True)
        models.joinpath("murasaki.gguf").write_bytes(b"not copied")
        migrate(self.home, "rossi", self.no_open_files)

        manifest, entry = manifest_entry(self.freya, "rossi")
        self.assertEqual(manifest["data_layout_version"], 1)
        self.assertEqual(entry["status"], "active")
        self.assertEqual(entry["mode"], "rossi-v1")
        self.assertEqual(entry["schema_version"], 5)
        self.assertEqual(entry["data_version"], 2)

        target = self.freya / "projects/rossi/database/breeze_db.sqlite3"
        self.assertEqual(page(target), 30)
        self.assertFalse((self.freya / "projects/rossi/library/mt_bench_models").exists())
        backup, = self.freya.glob("system/migrations/backups/*/db/breeze_db.sqlite3")
        self.assertEqual(page(backup), 30)
        self.assertIn("已经激活", migrate(self.home, "rossi", self.no_open_files))
        with closing(sqlite3.connect(target)) as db, db:
            db.execute("UPDATE history SET page=35")
        rollback(self.home, "rossi", self.no_open_files)
        _, rolled = manifest_entry(self.freya, "rossi")
        self.assertEqual(rolled["status"], "rolled_back")
        self.assertEqual((page(old), page(backup), page(target)), (30, 30, 35))
        with self.assertRaisesRegex(Unsafe, "目标已存在"):
            migrate(self.home, "rossi", self.no_open_files)

    def test_rollback_requires_every_original_even_if_their_content_was_identical(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 30)
        venire = self.support / "com.hibernalglow.venire"
        shutil.copytree(self.rossi, venire)
        migrate(self.home, "rossi", self.no_open_files)
        moved = self.home / "renamed-venire"
        venire.rename(moved)
        with self.assertRaisesRegex(Unsafe, "原目录缺失"):
            rollback(self.home, "rossi", self.no_open_files)
        _, entry = manifest_entry(self.freya, "rossi")
        self.assertEqual(entry["status"], "active")
        moved.rename(venire)
        rollback(self.home, "rossi", self.no_open_files)
        _, entry = manifest_entry(self.freya, "rossi")
        self.assertEqual(entry["status"], "rolled_back")

    def test_ptilo_rollback_checks_original_and_backup_without_overwriting_freya(self):
        old = self.home / ".ptilo/ptilo_room.db"
        db_at(old, 30)
        migrate(self.home, "ptilo", self.no_open_files)
        backup, = self.freya.glob("system/migrations/backups/*/ptilo_room.db")
        original = old.read_bytes()
        self.assertEqual(backup.read_bytes(), original)
        old.write_bytes(b"different")
        with self.assertRaisesRegex(Unsafe, "原目录缺失、变化"):
            rollback(self.home, "ptilo", self.no_open_files)
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "active")
        old.write_bytes(original)
        backup.write_bytes(b"different")
        with self.assertRaisesRegex(Unsafe, "备份与切换清单不符"):
            rollback(self.home, "ptilo", self.no_open_files)
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "active")
        backup.write_bytes(original)
        rollback(self.home, "ptilo", self.no_open_files)
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "rolled_back")
        self.assertEqual(page(self.freya / "projects/ptilo/database/ptilo_room.db"), 30)

    def test_rollback_refuses_outside_backup_reference(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 30)
        migrate(self.home, "rossi", self.no_open_files)
        migrations = self.freya / "system/migrations"
        (migrations / "rossi.cutover").write_text("../../external-directory\n")
        with self.assertRaisesRegex(Unsafe, "回执无效"):
            rollback(self.home, "rossi", self.no_open_files)
        _, entry = manifest_entry(self.freya, "rossi")
        self.assertEqual(entry["status"], "active")

    def prepare_download(self, directory):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 1)
        with closing(sqlite3.connect(old)) as db, db:
            db.execute("CREATE TABLE UnifiedComicDownload "
                       "(id INTEGER PRIMARY KEY, storageRoot TEXT, deleted INTEGER)")
            db.execute("INSERT INTO UnifiedComicDownload VALUES (1, ?, 0)", (str(directory),))
        return old

    def test_rossi_rebases_only_a_verified_copied_download(self):
        directory = self.rossi / "files/downloads/source/book"
        directory.mkdir(parents=True)
        image = directory / "01.webp"
        image.write_bytes(b"original bytes")
        old = self.prepare_download(directory)
        migrate(self.home, "rossi", self.no_open_files)
        target = self.freya / "projects/rossi"
        copy = target / "downloads/source/book"
        with closing(sqlite3.connect(target / "database/breeze_db.sqlite3")) as db:
            self.assertEqual(db.execute("SELECT storageRoot FROM UnifiedComicDownload").fetchone(), (str(copy),))
        with closing(sqlite3.connect(old)) as db:
            self.assertEqual(db.execute("SELECT storageRoot FROM UnifiedComicDownload").fetchone(), (str(directory),))
        self.assertEqual((copy / "01.webp").read_bytes(), image.read_bytes())
        rollback(self.home, "rossi", self.no_open_files)
        self.assertTrue(image.is_file())
        self.assertTrue((copy / "01.webp").is_file())

    def test_rossi_keeps_breeze_download_in_place(self):
        breeze = self.support / "com.zephyr.breeze/files/downloads/source/book"
        breeze.mkdir(parents=True)
        picture = breeze / "01.webp"
        picture.write_bytes(b"upstream")
        self.prepare_download(breeze)
        migrate(self.home, "rossi", self.no_open_files)
        target = self.freya / "projects/rossi"
        _, entry = manifest_entry(self.freya, "rossi")
        self.assertEqual(entry["status"], "active")
        with closing(sqlite3.connect(target / "database/breeze_db.sqlite3")) as db:
            self.assertEqual(db.execute("SELECT storageRoot FROM UnifiedComicDownload").fetchone(), (str(breeze),))
        self.assertFalse((target / "downloads/source/book").exists())
        self.assertEqual(list(target.rglob("*.webp")), [])
        self.assertEqual(picture.read_bytes(), b"upstream")

    def test_rossi_refuses_breeze_path_outside_downloads(self):
        other = self.support / "com.zephyr.breeze/other/source/book"
        other.mkdir(parents=True)
        picture = other / "01.webp"
        picture.write_bytes(b"upstream")
        self.prepare_download(other)
        with self.assertRaisesRegex(Unsafe, "未确认的旧目录"):
            migrate(self.home, "rossi", self.no_open_files)
        self.assertFalse((self.freya / "manifest.json").exists())
        self.assertEqual(picture.read_bytes(), b"upstream")

    def test_rossi_does_not_publish_if_download_was_not_copied(self):
        self.prepare_download(self.rossi / "files/downloads/source/book")
        with self.assertRaisesRegex(Unsafe, "对应目录缺失"):
            migrate(self.home, "rossi", self.no_open_files)
        self.assertFalse((self.freya / "manifest.json").exists())

    def test_divergent_rossi_sources_are_not_chosen(self):
        db_at(self.rossi / "db/breeze_db.sqlite3", 30)
        db_at(self.support / "com.hibernalglow.venire/db/breeze_db.sqlite3", 35)
        with self.assertRaisesRegex(Unsafe, "分叉"):
            migrate(self.home, "rossi", self.no_open_files)
        self.assertFalse((self.freya / "projects/rossi").exists())

    def test_ptilo_wal_is_checkpointed_on_copy_not_on_source(self):
        old = self.home / ".ptilo/ptilo_room.db"
        db_at(old, 1)
        with sqlite3.connect(old) as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("UPDATE history SET page=2")
            db.commit()
            wal = old.with_suffix(".db-wal")
            artifact = self.home / "crash"
            artifact.mkdir()
            shutil.copyfile(old, artifact / old.name)
            shutil.copyfile(wal, artifact / wal.name)
            self.assertGreater(wal.stat().st_size, 0)
        db.close()
        shutil.copyfile(artifact / old.name, old)
        shutil.copyfile(artifact / wal.name, wal)
        old_wal = wal.read_bytes()
        migrate(self.home, "ptilo", self.no_open_files)
        self.assertEqual(page(self.freya / "projects/ptilo/database/ptilo_room.db"), 2)
        self.assertEqual(wal.read_bytes(), old_wal)
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "active")
        self.assertEqual(entry["mode"], "room-v1")

    def test_ptilo_rust_only_and_known_legacy_are_refused(self):
        db_at(self.home / ".ptilo/ptilo_rust.db", 2)
        with self.assertRaisesRegex(Unsafe, "仍需要 Room"):
            select(self.home, "ptilo", self.no_open_files)
        db_at(self.home / ".ptilo/ptilo_room.db", 1)
        db_at(self.home / ".ptilo/ptilo_desktop.db", 3)
        with self.assertRaisesRegex(Unsafe, "多库"):
            migrate(self.home, "ptilo", self.no_open_files)
        self.assertFalse((self.freya / "projects/ptilo").exists())

    def dual_source(self, strict=False):
        ptilo = self.home / ".ptilo"
        db_at(ptilo / "ptilo_room.db", 1)
        db_at(ptilo / "ptilo_rust.db", 2)
        ptilo.joinpath("rust_bridge.log").write_text("started\n")
        if strict:
            ptilo.joinpath("rust_bridge_config.properties").write_text("strictRustNoFallback=true\n")
        return ptilo

    def test_ptilo_room_and_rust_select_dual_without_logs(self):
        self.dual_source()
        _, files, mode, _ = select(self.home, "ptilo", self.no_open_files)
        self.assertEqual(mode, "dual-v1")
        self.assertNotIn("rust_bridge.log", files)

    def test_ptilo_dual_with_strict_native_mode_migrates_both(self):
        self.dual_source(strict=True)
        migrate(self.home, "ptilo", self.no_open_files)
        db_dir = self.freya / "projects/ptilo/database"
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "active")
        self.assertEqual(entry["mode"], "dual-v1")
        self.assertEqual((page(db_dir / "ptilo_room.db"), page(db_dir / "ptilo_rust.db")), (1, 2))
        self.assertFalse((self.freya / "projects/ptilo/rust_bridge.log").exists())

    def test_ptilo_dual_rollback_keeps_freya_copy(self):
        ptilo = self.dual_source()
        migrate(self.home, "ptilo", self.no_open_files)
        ptilo.joinpath("rust_bridge.log").write_text("restarted\n")
        rollback(self.home, "ptilo", self.no_open_files)
        _, entry = manifest_entry(self.freya, "ptilo")
        self.assertEqual(entry["status"], "rolled_back")
        self.assertEqual(page(self.freya / "projects/ptilo/database/ptilo_rust.db"), 2)

    def test_ptilo_room_with_strict_native_mode_is_refused(self):
        old = self.home / ".ptilo/ptilo_room.db"
        db_at(old, 1)
        old.with_name("rust_bridge_config.properties").write_text("strictRustNoFallback=true\n")
        with self.assertRaisesRegex(Unsafe, "严格模式"):
            select(self.home, "ptilo", self.no_open_files)

    def test_verifies_source_again_and_keeps_activation_missing_on_race(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 1)
        checks = 0

        def mutate_on_second_check(_):
            nonlocal checks
            checks += 1
            if checks == 2:
                with closing(sqlite3.connect(old)) as db, db:
                    db.execute("UPDATE history SET page=2")

        with self.assertRaisesRegex(Unsafe, "发生变化"):
            migrate(self.home, "rossi", mutate_on_second_check)
        self.assertFalse((self.freya / "manifest.json").exists())

    def test_busy_or_invalid_database_never_published(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        old.parent.mkdir(parents=True)
        old.write_bytes(b"invalid")

        def busy(_):
            raise Unsafe("busy")

        with self.assertRaisesRegex(Unsafe, "busy"):
            migrate(self.home, "rossi", busy)
        with self.assertRaisesRegex(Unsafe, "未识别"):
            migrate(self.home, "rossi", self.no_open_files)
        self.assertFalse((self.freya / "manifest.json").exists())

    @unittest.skipUnless(sys.platform == "darwin", "macOS lsof gate")
    def test_real_lsof_refuses_a_live_sqlite_handle(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 30)
        with old.open("rb"):
            with self.assertRaisesRegex(Unsafe, "目录未被使用"):
                active_open_files(self.rossi)


if __name__ == "__main__":
    unittest.main()
