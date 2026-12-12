#!/usr/bin/env python3
"""Static UI design-system regression gate for Venire (P0/P1/P2 legacy MD cleanup).

Ensures legacy Material widgets do not creep back into business code across:
  - flutter/apps/**/lib
  - flutter/modules/**/lib
  - flutter/packages/**/lib (excluding venire_design_system itself)
  - vendor/ptilo/flutter/lib
  - vendor/rossi/lib
"""

from __future__ import annotations

import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

SCAN_DIRS = [
    ROOT / "flutter" / "apps",
    ROOT / "flutter" / "modules",
    ROOT / "flutter" / "packages",
    ROOT / "vendor" / "ptilo" / "flutter" / "lib",
    ROOT / "vendor" / "rossi" / "lib",
]

SKIP_DIR_NAMES = {".dart_tool", "build", "upstream", ".git", "test"}


class Rule:
    def __init__(
        self,
        name: str,
        pattern: str,
        allow_files: set[str] | None = None,
    ) -> None:
        self.name = name
        self.regex = re.compile(pattern)
        self.allow_files = allow_files or set()


RULES = [
    Rule(
        "Legacy Popup/Dropdown Menus (PopupMenuButton / showMenu / DropdownButton*)",
        r"\b(?:PopupMenuButton|showMenu|DropdownButtonFormField|DropdownButton)\b",
    ),
    Rule(
        "Legacy Dialogs (AlertDialog / SimpleDialog)",
        r"\b(?:AlertDialog|SimpleDialog)\b",
    ),
    Rule(
        "Legacy Bottom Sheet (showModalBottomSheet)",
        r"\bshowModalBottomSheet\b",
        allow_files={"vendor/rossi/lib/ui/components/calm_feedback.dart"},
    ),
    Rule(
        "Raw SegmentedButton",
        r"\bSegmentedButton(?:<|\s*\()",
    ),
    Rule(
        "Legacy ListTile Toggles (SwitchListTile / CheckboxListTile / RadioListTile)",
        r"\b(?:SwitchListTile|CheckboxListTile|RadioListTile)\b",
        allow_files={
            "flutter/apps/venire_studio/lib/src/definitions/core_definitions.dart",
        },
    ),
    Rule(
        "Legacy Material Icons (Icon(Icons.*))",
        r"\bIcon\s*\(\s*Icons\.",
        allow_files={
            "flutter/apps/venire_studio/lib/src/definitions/core_definitions.dart",
        },
    ),
    Rule(
        "Legacy SnackBar / showSnackBar",
        r"\b(?:SnackBar|showSnackBar)\s*\(",
    ),
    Rule(
        "Hardcoded OutlineInputBorder",
        r"\bOutlineInputBorder\s*\(",
        allow_files={
            "vendor/rossi/lib/util/theme/expressive_theme.dart",
        },
    ),
    Rule(
        "Legacy ProgressIndicator (CircularProgressIndicator / LinearProgressIndicator)",
        r"\b(?:CircularProgressIndicator|LinearProgressIndicator)\s*\(",
    ),
    Rule(
        "Legacy Divider / VerticalDivider",
        r"(?<![A-Za-z0-9_])(?:Vertical)?Divider\s*\(",
    ),
    Rule(
        "Legacy Card (Card / Card.filled / Card.outlined)",
        r"(?<![A-Za-z0-9_])Card(?:\.filled|\.outlined)?\s*\(",
        allow_files={
            "vendor/rossi/lib/debug/show_color.dart",
            "vendor/rossi/lib/debug/qjs_runtime_debug_page.dart",
        },
    ),
    Rule(
        "Raw Switch / Checkbox / Slider",
        r"(?<![A-Za-z0-9_])(?:Switch(?:\.adaptive)?|Checkbox|Slider)\s*\(",
        allow_files={
            "vendor/rossi/lib/ui/components/calm_controls.dart",
            "vendor/rossi/lib/page/comic_read/widgets/controls/slider.dart",
            "vendor/rossi/lib/page/setting/real_sr/widgets/parts/upscale_conditions_card_editor_part.dart",
        },
    ),
]


def iter_dart_lib_files() -> list[Path]:
    files: list[Path] = []
    for base in SCAN_DIRS:
        if not base.exists():
            continue
        for dp, dns, fns in os.walk(base):
            dns[:] = [d for d in dns if d not in SKIP_DIR_NAMES]
            rel_dp = Path(dp).relative_to(ROOT).as_posix()
            # Skip the design-system implementation package itself.
            if rel_dp.startswith("flutter/packages/venire_design_system"):
                continue
            # For flutter/apps|modules|packages, only inspect lib/ trees.
            if base.name in {"apps", "modules", "packages"}:
                parts = Path(rel_dp).parts
                if "lib" not in parts:
                    continue
            for fn in fns:
                if fn.endswith(".dart"):
                    files.append(Path(dp) / fn)
    return sorted(files)


def main() -> int:
    dart_files = iter_dart_lib_files()
    violations: list[tuple[str, str, int, str]] = []

    for path in dart_files:
        rel = path.relative_to(ROOT).as_posix()
        try:
            lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
        except OSError as exc:
            print(f"[verify_ui_design_system] failed to read {rel}: {exc}", file=sys.stderr)
            return 2

        for idx, line in enumerate(lines, 1):
            stripped = line.lstrip()
            if stripped.startswith("//") or stripped.startswith("///"):
                continue
            for rule in RULES:
                if rel in rule.allow_files:
                    continue
                if rule.regex.search(line):
                    violations.append((rule.name, rel, idx, stripped[:110]))

    if violations:
        print(f"❌ UI Design System gate failed ({len(violations)} violation(s)):", file=sys.stderr)
        for rule_name, rel, line_no, text in violations:
            print(f"  - [{rule_name}] {rel}:{line_no}: {text}", file=sys.stderr)
        return 1

    print(
        f"✅ UI Design System gate passed ({len(dart_files)} Dart files, {len(RULES)} rules, 0 violations)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
