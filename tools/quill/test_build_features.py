"""Inspect real Cargo build plans without compiling or launching a GUI host."""

import json
import os
from pathlib import Path
import subprocess
import unittest


WORKBENCH = Path(__file__).resolve().parents[2] / "nsh" / "workbench"
CONFIG = Path(__file__).with_name("dev.toml").resolve()
QUILL = Path(os.environ.get("QUILL_DIR") or WORKBENCH.parents[2] / "quill").resolve()


def build_targets(manifest, *args, embedded=False, release=False):
    command = [
        "cargo", "+nightly", "build", "--locked", "--offline",
        "--manifest-path", str(manifest), *args,
        "-Z", "unstable-options", "--unit-graph",
    ]
    if embedded:
        command.extend(["--config", str(CONFIG)])
    if release:
        command.append("--release")
    graph = subprocess.check_output(
        command, cwd=WORKBENCH,
        env={**os.environ, "RUSTFLAGS": "-Z share-generics=y"},
    )
    return {unit["target"]["name"]: unit for unit in json.loads(graph)["units"]}


class QuillBuildFeatures(unittest.TestCase):
    def check_shared_ui(self, targets):
        self.assertEqual(targets["quill_embed"]["target"]["crate_types"], ["rlib"])
        self.assertNotIn("standalone-demos", targets["quill_embed"]["features"])
        self.assertNotIn("demo-capture", targets["quill_embed"]["features"])
        self.assertIn("quill_thorvg", targets)
        for name in ("quill", "quill_embed"):
            profile = targets[name]["profile"]
            self.assertEqual(str(profile["opt_level"]), "0")
            self.assertEqual(profile["codegen_units"], 128)
            self.assertTrue(profile["incremental"])

    def test_quill_is_opt_in(self):
        for host, preset in (
            ("venire-gpui-host", "with-app-all"),
            ("venire-skwir-gpui-host", "with-full"),
        ):
            with self.subTest(host=host):
                manifest = f"hosts/{host}/Cargo.toml"
                base = build_targets(manifest, "--features", preset)
                self.assertFalse({name for name in base if "quill" in name})
                self.assertIn("venire_reader", base)
                self.assertIn("venire_state_nshm", base)
                if preset == "with-full":
                    self.assertIn("skwir_ui", base)
                    self.assertIn("venire_novel_nshm", base)
                enabled = build_targets(
                    manifest, "--features", preset + ",with-quill", embedded=True,
                )
                self.check_shared_ui(enabled)
                self.assertNotIn("venire_quill_view", enabled)

    def test_appkit_builds_one_adapter(self):
        targets = build_targets(QUILL / "Cargo.toml", "-p", "quill-macos-view", embedded=True)
        self.check_shared_ui(targets)
        self.assertEqual(targets["venire_quill_view"]["target"]["crate_types"], ["cdylib"])

    def test_release_and_standalone_keep_normal_settings(self):
        targets = build_targets(
            QUILL / "Cargo.toml", "-p", "quill-macos-view", embedded=True, release=True,
        )
        for name in ("quill", "quill_embed"):
            self.assertNotEqual(str(targets[name]["profile"]["opt_level"]), "0")
        standalone = build_targets(QUILL / "Cargo.toml", "-p", "quill", "--bin", "quill")
        self.assertIn("standalone-demos", standalone["quill"]["features"])
        self.assertNotIn("quill_embed", standalone)


if __name__ == "__main__":
    unittest.main()
