"""Exercise automatic mount and rejection paths without attaching real disks."""

from pathlib import Path
import plistlib
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import box_image


class BoxImageTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.image = self.root / "BOX" / "VenireBuild.sparsebundle"
        self.image.mkdir(parents=True)
        self.volume = self.root / "VenireBuild"

    def ensure(self):
        box_image.ensure_mounted(self.image, self.volume, self.root)

    def test_mount_once_and_recheck_after_waiting_for_lock(self):
        with patch.object(Path, "is_mount", side_effect=[True, False, False, True, False, True]), \
                patch.object(box_image.subprocess, "run") as run, \
                patch.object(box_image, "check_volume") as check:
            self.ensure()
            self.ensure()
            run.assert_called_once_with(
                ["diskutil", "image", "attach", "--mountPoint",
                 self.volume, self.image], check=True, stdout=box_image.subprocess.DEVNULL,
            )
            self.assertEqual(check.call_count, 2)

    def test_missing_disk_and_occupied_mount_point(self):
        self.volume.mkdir()
        with patch.object(box_image.subprocess, "run") as run:
            with self.assertRaisesRegex(RuntimeError, "找不到"):
                self.ensure()
            with patch.object(Path, "is_mount", side_effect=[True, False, False]):
                with self.assertRaisesRegex(RuntimeError, "已被占用"):
                    self.ensure()
            run.assert_not_called()

    def test_verify_backing_image_filesystem_and_write_access(self):
        self.volume.mkdir()
        item = {"image-path": str(self.image),
                "system-entities": [{"mount-point": str(self.volume)}]}
        info = plistlib.dumps({"images": [item]})
        disk = {"MountPoint": str(self.volume), "FilesystemType": "apfs", "WritableVolume": True}
        with patch.object(box_image.subprocess, "check_output") as query:
            query.side_effect = [info, plistlib.dumps(disk)]
            box_image.check_volume(self.image, self.volume)
            query.side_effect = [info]
            with self.assertRaisesRegex(RuntimeError, "拒绝写入"):
                box_image.check_volume(self.root / "other.sparsebundle", self.volume)
            for change in ({"WritableVolume": False}, {"FilesystemType": "ntfs"},
                           {"MountPoint": "/"}):
                query.side_effect = [info, plistlib.dumps({**disk, **change})]
                with self.assertRaisesRegex(RuntimeError, "APFS"):
                    box_image.check_volume(self.image, self.volume)


if __name__ == "__main__":
    unittest.main()
