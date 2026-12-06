import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

from migrate import Unsafe, active_open_files, migrate, rollback, roots, select


def db_at(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with sqlite3.connect(path) as db:
        db.execute("CREATE TABLE history (page INTEGER)")
        db.execute("INSERT INTO history VALUES (?)", (value,))


def page(path):
    with sqlite3.connect(path) as db:
        return db.execute("SELECT page FROM history").fetchone()[0]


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
        active = self.freya / "metadata/rossi.active"
        target = self.freya / "data/rossi/db/breeze_db.sqlite3"
        self.assertEqual(active.read_text().strip(), "rossi-v1")
        self.assertEqual(page(target), 30)
        self.assertFalse(target.parents[1].joinpath("files/mt_bench_models").exists())
        backup, = self.freya.glob("metadata/backups/*/db/breeze_db.sqlite3")
        self.assertEqual(page(backup), 30)
        self.assertIn("已经激活", migrate(self.home, "rossi", self.no_open_files))
        with sqlite3.connect(target) as db:
            db.execute("UPDATE history SET page=35")
        rollback(self.home, "rossi", self.no_open_files)
        self.assertFalse(active.exists())
        self.assertEqual((page(old), page(backup), page(target)), (30, 30, 35))
        with self.assertRaisesRegex(Unsafe, "目标已存在"):
            migrate(self.home, "rossi", self.no_open_files)

    def test_divergent_rossi_sources_are_not_chosen(self):
        db_at(self.rossi / "db/breeze_db.sqlite3", 30)
        db_at(self.support / "com.hibernalglow.venire/db/breeze_db.sqlite3", 35)
        with self.assertRaisesRegex(Unsafe, "分叉"):
            migrate(self.home, "rossi", self.no_open_files)
        self.assertFalse((self.freya / "data/rossi").exists())

    def test_ptilo_wal_is_checkpointed_on_copy_not_on_source(self):
        old = self.home / ".ptilo/ptilo_room.db"
        db_at(old, 1)
        # Copy a plausible crash image (main + complete WAL, no active handles).
        import shutil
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
        self.assertEqual(page(self.freya / "data/ptilo/ptilo_room.db"), 2)
        self.assertEqual(wal.read_bytes(), old_wal)
        self.assertEqual((self.freya / "metadata/ptilo.active").read_text().strip(), "room-v1")

    def test_ptilo_parallel_engines_known_legacy_and_rust_only_are_refused(self):
        db_at(self.home / ".ptilo/ptilo_rust.db", 2)
        with self.assertRaisesRegex(Unsafe, "仍需要 Room"):
            select(self.home, "ptilo", self.no_open_files)
        db_at(self.home / ".ptilo/ptilo_room.db", 1)
        with self.assertRaisesRegex(Unsafe, "多库"):
            migrate(self.home, "ptilo", self.no_open_files)
        self.assertFalse((self.freya / "data/ptilo").exists())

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
                with sqlite3.connect(old) as db:
                    db.execute("UPDATE history SET page=2")

        with self.assertRaisesRegex(Unsafe, "发生变化"):
            migrate(self.home, "rossi", mutate_on_second_check)
        self.assertFalse((self.freya / "metadata/rossi.active").exists())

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
        self.assertFalse((self.freya / "metadata/rossi.active").exists())

    @unittest.skipUnless(sys.platform == "darwin", "macOS lsof gate")
    def test_real_lsof_refuses_a_live_sqlite_handle(self):
        old = self.rossi / "db/breeze_db.sqlite3"
        db_at(old, 30)
        with old.open("rb"):
            with self.assertRaisesRegex(Unsafe, "目录未被使用"):
                active_open_files(self.rossi)
