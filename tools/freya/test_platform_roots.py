import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

import migrate
from migrate import Unsafe, legacy_candidates, roots


class PlatformRootsTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.home = Path(temp.name)

    def test_macos_uses_dot_freya(self):
        support, root = roots(self.home, "darwin", {})
        self.assertEqual(support, self.home / "Library/Application Support")
        self.assertEqual(root, self.home / ".freya")

    def test_windows_uses_userprofile_dot_freya(self):
        profile = str(self.home / "WinProfile")
        _, root = roots(self.home, "win32", {"USERPROFILE": profile})
        self.assertEqual(root, Path(profile) / ".freya")
        for env in ({}, {"USERPROFILE": "rel"}):
            with self.assertRaises(Unsafe):
                roots(self.home, "win32", env)

    def test_linux_uses_dot_freya_and_xdg_support(self):
        xdg = str(self.home / "xdg")
        support, root = roots(self.home, "linux", {"XDG_DATA_HOME": xdg})
        self.assertEqual(support, Path(xdg))
        self.assertEqual(root, self.home / ".freya")
        fallback_support, fallback_root = roots(self.home, "linux", {"XDG_DATA_HOME": "rel"})
        self.assertEqual(fallback_support, self.home / ".local/share")
        self.assertEqual(fallback_root, self.home / ".freya")

    def test_unknown_platform_refused(self):
        with self.assertRaises(Unsafe):
            roots(self.home, "freebsd", {})

    def test_rossi_sources_not_wired_off_macos(self):
        for platform in ("win32", "linux"):
            with self.assertRaisesRegex(Unsafe, "尚未接线"):
                legacy_candidates(self.home, "rossi", platform)
        self.assertEqual(legacy_candidates(self.home, "ptilo", "linux"), [self.home / ".ptilo"])

    def test_apply_and_rollback_gated_off_macos(self):
        for platform in ("win32", "linux"):
            for flag in ("--apply", "--rollback"):
                with mock.patch.object(sys, "platform", platform), \
                        mock.patch.object(sys, "argv", ["migrate.py", "ptilo", flag]), \
                        mock.patch.object(migrate, "migrate") as m, \
                        mock.patch.object(migrate, "rollback") as r:
                    with self.assertRaises(SystemExit) as exit_:
                        migrate.main()
                    self.assertEqual(exit_.exception.code, 2)
                    m.assert_not_called()
                    r.assert_not_called()

    def test_dry_run_not_gated_off_macos(self):
        with mock.patch.object(sys, "platform", "linux"), \
                mock.patch.object(sys, "argv", ["migrate.py", "ptilo"]), \
                mock.patch.object(migrate, "select", return_value=(Path("/x"), {}, "room-v1", ())) as s:
            migrate.main()
            s.assert_called_once()


if __name__ == "__main__":
    unittest.main()
