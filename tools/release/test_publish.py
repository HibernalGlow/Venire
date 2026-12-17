import unittest
from unittest.mock import patch

from publish import check_draft, previous


def asset(name):
    return {"state": "uploaded", "size": 1, "name": name}


class PublishTest(unittest.TestCase):
    def setUp(self):
        self.release = dict(isDraft=True, tagName="venire-v1.1.0", targetCommitish="abc",
                            assets=[asset("Venire-1.1.0-arm64.apk"), asset("Venire-1.1.0-macOS.zip")])

    def verify(self):
        check_draft(self.release, "venire", "1.1.0", "abc")

    def test_complete(self):
        self.verify()

    def test_incomplete(self):
        for change in [dict(size=0), dict(state="new"), dict(name="Venire-1.0.0-arm64.apk")]:
            self.release["assets"][0] = asset("Venire-1.1.0-arm64.apk") | change
            self.assertRaises(ValueError, self.verify)
        self.release["assets"] = [asset("Venire-1.1.0-arm64.apk")]
        self.assertRaises(ValueError, self.verify)

    def test_wrong_target_or_public(self):
        for key, value in (("isDraft", False), ("tagName", "rossi-v1.1.0"),
                           ("targetCommitish", "def")):
            with patch.dict(self.release, {key: value}):
                self.assertRaises(ValueError, self.verify)

    def test_standalone(self):
        for name in ("ptilo", "rossi"):
            self.release.update(tagName=name + "-v2.0.0",
                                assets=[asset(name.title() + "-2.0.0-arm64.apk")])
            check_draft(self.release, name, "2.0.0", "abc")

    @patch("publish.git")
    def test_only_existing_product_tags(self, git):
        git.return_value = "rossi-v3.0.0\nvenire-v2.0.0-beta"
        self.assertIsNone(previous("venire", "abc"))
        git.return_value += "\nvenire-v1.1.0"
        self.assertEqual(previous("venire", "abc"), "venire-v1.1.0")
