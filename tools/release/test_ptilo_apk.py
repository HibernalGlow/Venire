import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from ptilo_apk import ROOT, verify_apk, version_code


class PtiloApkTest(unittest.TestCase):
    def test_version_progression(self):
        versions = ["1.0.0", "1.2.0", "1.2.1", "1.2.99", "1.3.0", "1.99.99", "2.0.0"]
        self.assertEqual(list(map(version_code, versions)),
                         [10000, 10200, 10201, 10299, 10300, 19999, 20000])

    def test_invalid_and_colliding_versions(self):
        for version in ("0.1.0", "1.2", "1.2.0+1", "1.100.0", "1.0.100", "210000.0.1"):
            with self.subTest(version=version), self.assertRaises(ValueError):
                version_code(version)

    def test_linked_releases(self):
        config = json.loads((ROOT / "release-please-config.json").read_text())
        versions = json.loads((ROOT / ".release-please-manifest.json").read_text())
        groups = [set(p["components"]) for p in config["plugins"] if p["type"] == "linked-versions"]
        self.assertIn({"venire", "ptilo"}, groups)
        for path in ("flutter/apps/unified", "releases/ptilo"):
            self.assertEqual((ROOT / path / "version.txt").read_text().strip(),
                             versions["flutter/apps/unified"])
            self.assertEqual(versions[path], versions["flutter/apps/unified"])

    @patch("ptilo_apk.subprocess.check_output")
    def test_badging_must_match_both_fields(self, output):
        with TemporaryDirectory() as sdk, patch.dict(os.environ, ANDROID_HOME=sdk):
            aapt = Path(sdk) / "build-tools/37.0.0/aapt2"
            aapt.parent.mkdir(parents=True)
            aapt.touch()
            output.return_value = "package: versionCode='10200' versionName='1.2.0'"
            verify_apk("app.apk", "1.2.0", 10200)
            self.assertRaises(ValueError, verify_apk, "app.apk", "1.2.1", 10200)
            self.assertRaises(ValueError, verify_apk, "app.apk", "1.2.0", 10000)
