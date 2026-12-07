import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from migrate import Unsafe
from rossi_rehearsal import KEYED, rehearse


def fixture(path, comic, page, *, version=4):
    path.parent.mkdir(parents=True, exist_ok=True)
    db = sqlite3.connect(path)
    db.execute(f"PRAGMA user_version={version}")
    db.execute("PRAGMA journal_mode=WAL")
    db.execute("PRAGMA wal_autocheckpoint=0")
    extra = {
        "ComicFolder": ",syncId TEXT,typeData TEXT,deletedAt INTEGER",
        "ComicLink": ",typeData TEXT,comicUniqueKey TEXT,folderSyncId TEXT,deletedAt INTEGER",
        "UnifiedComicDownload": ",source TEXT,comicId TEXT,storageRoot TEXT,deleted INTEGER",
        "UnifiedComicFavorite": ",deleted INTEGER",
        "UnifiedComicHistory": ",pageIndex INTEGER",
    }
    for name in KEYED:
        db.execute(f'CREATE TABLE "{name}"(id INTEGER PRIMARY KEY AUTOINCREMENT,'
                   f'uniqueKey TEXT UNIQUE {extra.get(name, "")})')
    db.execute("CREATE TABLE UserSetting(secret TEXT)")
    db.commit()
    db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
    db.execute("INSERT INTO UnifiedComicDownload VALUES(1, ?, 'src', ?, '/not-a-real-path', 0)",
               (f"src:{comic}", comic))
    db.execute("INSERT INTO ComicLink VALUES(1, ?, 'download', ?, NULL, NULL)",
               (f"src:{comic}||download", f"src:{comic}"))
    db.execute("INSERT INTO UnifiedComicHistory VALUES(1, 'src:shared', ?)", (page,))
    db.execute("INSERT INTO UserSetting VALUES(?)", (f"private-{comic}",))
    db.commit()
    return db


class RossiRehearsalTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.support = Path(temp.name)
        self.scratch = self.support / "scratch"
        self.scratch.mkdir()

    def db(self, app, comic, page, **kwargs):
        path = self.support / f"com.hibernalglow.{app}/db/breeze_db.sqlite3"
        conn = fixture(path, comic, page, **kwargs)
        self.addCleanup(conn.close)
        self.assertGreater(Path(str(path) + "-wal").stat().st_size, 0)
        return conn

    def test_wal_progress_and_download_keys_are_preserved_without_activating(self):
        left = self.db("venire", "first", 10)
        right = self.db("rossi", "second", 12)
        out = rehearse(self.support, self.scratch)
        dl = out["tables"]["UnifiedComicDownload"]
        self.assertEqual((dl["id_collisions"], dl["scratch_union"]), (1, 2))
        self.assertEqual(out["preexisting_dangling_links_in_union"], 0)
        history = out["tables"]["UnifiedComicHistory"]
        self.assertEqual(history["differing_columns"], {"pageIndex": 1})
        self.assertIn("UserSetting", out["other_main_db_differences_not_merged"])
        self.assertNotIn("private-", str(out))
        with closing(sqlite3.connect(self.scratch / "candidate.sqlite3")) as candidate:
            self.assertEqual(candidate.execute(
                "SELECT id,uniqueKey FROM UnifiedComicDownload ORDER BY id").fetchall(),
                [(1, "src:first"), (2, "src:second")])
            self.assertEqual(candidate.execute("SELECT pageIndex FROM UnifiedComicHistory")
                             .fetchall(), [(10,)])
        self.assertEqual(left.execute("SELECT id FROM UnifiedComicDownload").fetchall(), [(1,)])
        self.assertEqual(right.execute("SELECT id FROM UnifiedComicDownload").fetchall(), [(1,)])
        self.assertFalse((self.support / "Freya").exists())
        self.assertFalse((self.support / ".freya").exists())

    def test_settings_wal_differences_are_reported_without_values_or_changes(self):
        sources = {}
        for app in ("venire", "rossi"):
            self.db(app, app, 10)
            settings = self.support / f"com.hibernalglow.{app}/db/settings.db"
            db = sqlite3.connect(settings)
            self.addCleanup(db.close)
            db.execute("PRAGMA journal_mode=WAL")
            db.execute("PRAGMA wal_autocheckpoint=0")
            db.execute("CREATE TABLE kv (secret TEXT)")
            db.execute("PRAGMA wal_checkpoint(TRUNCATE)")
            db.execute("INSERT INTO kv VALUES(?)", (f"private-{app}",))
            db.commit()
            wal = settings.with_suffix(".db-wal")
            self.assertGreater(wal.stat().st_size, 0)
            sources[wal] = wal.read_bytes()

        report = rehearse(self.support, self.scratch)["legacy_settings_db_not_merged"]
        self.assertEqual(report, {"comparison": "different",
                                  "tables": {"kv": {"venire_only": 1, "rossi_only": 1}}})
        self.assertNotIn("private-", str(report))
        self.assertEqual({wal: wal.read_bytes() for wal in sources}, sources)
        self.assertFalse((self.support / "Freya").exists())
        self.assertFalse((self.support / ".freya").exists())

    def test_schema_mismatch_refuses_union(self):
        self.db("venire", "first", 10)
        self.db("rossi", "second", 12, version=5)
        with self.assertRaisesRegex(Unsafe, "schema"):
            rehearse(self.support, self.scratch)

    def test_reused_key_cannot_claim_a_different_download(self):
        self.db("venire", "first", 10)
        db = self.db("rossi", "second", 12)
        db.execute("UPDATE UnifiedComicDownload SET uniqueKey='src:first'")
        db.commit()
        with self.assertRaisesRegex(Unsafe, "业务键"):
            rehearse(self.support, self.scratch)


if __name__ == "__main__":
    unittest.main()
