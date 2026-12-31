"""Preview entry-point tests. Never launch an NSH host or compile Rust."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import site_preview as preview


class SitePreviewTest(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.target = Path(directory.name)
        self.host = self.target / "site-preview/bin" / preview.HOST_NAME
        paths = patch.multiple(preview, TARGET=self.target, PREVIEW_HOST=self.host)
        paths.start()
        self.addCleanup(paths.stop)

    def test_workbench_fallback_requires_new_facades_and_prefers_site_host(self):
        fallback = self.target / "debug" / preview.HOST_NAME
        fallback.parent.mkdir()
        fallback.write_bytes(b"engineCreate")
        fallback.chmod(0o700)
        with self.assertRaisesRegex(SystemExit, "--build-host"):
            preview.resolve_host()
        fallback.write_bytes(b"engineCreate\0scrollChromeCreate")
        self.assertEqual(preview.resolve_host(), fallback)
        self.host.parent.mkdir(parents=True)
        self.host.write_bytes(fallback.read_bytes())
        self.host.chmod(0o700)
        self.assertEqual(preview.resolve_host(), self.host)

    def test_cache_detects_changed_or_missing_transitive_sources(self):
        source = self.target / "feed.tsx"
        source.touch()
        bundle = self.target / "bundle.nshc"
        bundle.touch()
        (self.target / "sources.json").write_text('["feed.tsx"]')
        self.assertTrue(preview.fresh(self.target, bundle))
        newer = bundle.stat().st_mtime_ns + 1_000_000_000
        os.utime(source, ns=(newer, newer))
        self.assertFalse(preview.fresh(self.target, bundle))
        source.rename(self.target / "moved.tsx")
        self.assertFalse(preview.fresh(self.target, bundle))

    def test_cached_build_only_needs_no_host_cargo_or_window(self):
        out = self.target / "site-preview/rossi/out"
        out.mkdir(parents=True)
        (out / "bundle.nshc").touch()
        with (
            patch("sys.argv", ["preview", "--site", "rossi", "--cached", "--build-only"]),
            patch.object(preview, "resolve_host") as resolve,
            patch.object(preview.subprocess, "run") as run,
            patch.object(preview.os, "execv") as launch,
        ):
            preview.main()
            resolve.assert_not_called()
            run.assert_not_called()
            launch.assert_not_called()


if __name__ == "__main__":
    unittest.main()
