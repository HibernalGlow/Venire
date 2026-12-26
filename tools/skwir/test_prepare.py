"""Offline checks for local source selection and immutable fork caching."""
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import prepare


class ForkSourceTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.build = Path(tmp.name).resolve()
        self.source = self.build / "checkout"
        self.make_checkout(self.source)
        self.tree = prepare.LOCK["tree"]
        self.commit = prepare.LOCK["commit"]
        self.responses = {
            "branch": "venire",
            "merge-base": "",
            "head": self.commit,
            "checkout": "",
            "remote": prepare.REPO,
            "rev-parse": self.tree,
            "status": "",
        }
        for mock in (patch.object(prepare, "BUILD", self.build),
                     patch.object(prepare, "git", side_effect=self.git),
                     patch.dict(os.environ, {}, clear=True)):
            mock.start()
            self.addCleanup(mock.stop)

    @staticmethod
    def make_checkout(root):
        for f in (".git", "Cargo.toml", "Cargo.lock", "crates/venire-view/Cargo.toml",
                  "crates/skwir/src/tag_categories.rs", "crates/ptilo-dictionary/src/fuzzy.rs",
                  "vendor/zed/crates/gpui_macos/src/host_frame.rs"):
            path = root / f
            path.parent.mkdir(parents=True, exist_ok=True)
            path.touch()

    def git(self, root, cmd, *args, **kwargs):
        if args == ("--show-toplevel",):
            return str(root)
        if cmd == "rev-parse" and args == ("HEAD",):
            return self.responses["head"]
        return self.responses[cmd]

    def test_local_link_is_development_only(self):
        (self.build / "local").symlink_to(self.source)
        self.assertEqual(prepare.prepare(), self.source)
        os.environ["CI"] = "true"
        with patch.object(prepare, "pinned_checkout") as cached:
            self.assertEqual(prepare.prepare(), cached.return_value)

    def test_explicit_source_takes_precedence_and_checks_origin(self):
        (self.build / "local").symlink_to(self.build / "missing")
        os.environ["SKWIR_SOURCE"] = str(self.source)
        self.responses["remote"] = "git@github.com:HibernalGlow/skwir.git"
        self.assertEqual(prepare.prepare(), self.source)
        self.responses["remote"] = "https://github.com/skwir-org/skwir.git"
        with self.assertRaisesRegex(ValueError, "Expected origin"):
            prepare.prepare()

    def test_reject_wrong_branch_or_unpinned_detached(self):
        os.environ["SKWIR_SOURCE"] = str(self.source)
        self.responses["branch"] = "main"
        with self.assertRaisesRegex(ValueError, "Use venire"):
            prepare.prepare()
        self.responses["branch"] = ""
        self.assertEqual(prepare.prepare(), self.source)
        self.responses["rev-parse"] = "1" * 40
        with self.assertRaisesRegex(ValueError, "Use venire"):
            prepare.prepare()

    def test_ci_requires_pin_even_with_explicit_source(self):
        os.environ.update(SKWIR_SOURCE=str(self.source), CI="true")
        self.responses["rev-parse"] = "1" * 40
        with self.assertRaisesRegex(ValueError, "CI requires"):
            prepare.prepare()

    def test_invalid_pin_fails_before_clone(self):
        with patch.dict(prepare.LOCK, tree="../bad"):
            with self.assertRaisesRegex(ValueError, "Invalid tree"):
                prepare.prepare()

    def test_cache_must_be_complete_clean_and_pinned(self):
        dest = self.build / ("fork-" + self.commit)
        self.make_checkout(dest)
        self.assertEqual(prepare.prepare(), dest)
        self.responses["status"] = "?? extra.rs"
        with self.assertRaisesRegex(ValueError, "Modified fork cache"):
            prepare.prepare()
        self.responses.update(status="", **{"rev-parse": "2" * 40})
        with self.assertRaisesRegex(ValueError, "Modified fork cache"):
            prepare.prepare()
        (dest / "Cargo.lock").unlink()
        with self.assertRaisesRegex(ValueError, "missing Cargo.lock"):
            prepare.prepare()

    def test_cache_uses_matching_commit_instead_of_tip(self):
        with patch.object(prepare.sp, "run") as run:
            def command(args, **kwargs):
                if args[1] == "clone":
                    self.make_checkout(args[-1])
            run.side_effect = command
            with patch.object(prepare, "git", side_effect=self.git) as git:
                self.assertEqual(prepare.prepare(), self.build / ("fork-" + self.commit))
                self.assertTrue(any(c.args[1:] == ("checkout", "--quiet", "--detach", self.commit)
                                    for c in git.call_args_list))

    def test_missing_commit_never_falls_back_to_tip(self):
        def unrelated(root, cmd, *args, **kwargs):
            if cmd == "merge-base":
                raise prepare.sp.CalledProcessError(1, "git merge-base")
            return self.git(root, cmd, *args, **kwargs)
        with patch.object(prepare.sp, "run"), patch.object(prepare, "git", side_effect=unrelated):
            with self.assertRaises(prepare.sp.CalledProcessError):
                prepare.prepare()
        self.assertFalse((self.build / ("fork-" + self.commit)).exists())

    def test_same_tree_at_another_commit_is_not_the_pinned_build(self):
        self.responses["head"] = "3" * 40
        os.environ.update(SKWIR_SOURCE=str(self.source), CI="true")
        with self.assertRaisesRegex(ValueError, "CI requires"):
            prepare.prepare()
        del os.environ["SKWIR_SOURCE"]
        self.make_checkout(self.build / ("fork-" + self.commit))
        with self.assertRaisesRegex(ValueError, "Modified fork cache"):
            prepare.prepare()


if __name__ == "__main__":
    unittest.main()
