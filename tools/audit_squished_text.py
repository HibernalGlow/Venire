#!/usr/bin/env python3
"""Static detector for silent squished-text / vertical-stack risks in Flutter Row layouts.

Scans Dart UI files for `Row(...)` blocks where multiple buttons or segmented button
groups compete horizontally with an `Expanded`/`Flexible` `Text(...)` that lacks
explicit `maxLines` (or `VenireAdaptive*` / `LayoutBuilder` protection).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

DEFAULT_SCAN_ROOTS = [
    "flutter/packages",
    "flutter/modules",
    "flutter/apps",
    "vendor/ptilo/flutter/lib",
    "vendor/rossi/lib",
]

EXCLUDED_PATH_PARTS = {
    ".dart_tool",
    "build",
    "test",
    "goldens",
    "generated",
}

BUTTON_PATTERNS = (
    r"\bFilledButton\b",
    r"\bTextButton\b",
    r"\bOutlinedButton\b",
    r"\bElevatedButton\b",
    r"\bIconButton\b",
    r"\bM3EButton\b",
    r"\bM3EIconButton\b",
    r"\bConnectedButtonGroup\b",
    r"\bM3ESegmentedButton\b",
    r"\bSegmentedButton\b",
    r"\bActionChip\b",
    r"\bFilterChip\b",
    r"\bChoiceChip\b",
    r"\bPtiloCollectionFilterButton\b",
    r"\bPtiloCustomizableActionGroup\b",
)

SEGMENTED_GROUP_RE = re.compile(
    r"\b(?:ConnectedButtonGroup|M3ESegmentedButton|SegmentedButton)\b"
)
BUTTON_RE = re.compile("|".join(BUTTON_PATTERNS))
EXPANDED_TEXT_RE = re.compile(
    r"\b(?:Expanded|Flexible)\s*\([^)]*\bchild\s*:\s*(?:Tooltip\s*\([^)]*\bchild\s*:\s*)?Text\s*\(",
    re.DOTALL,
)
MAX_LINES_RE = re.compile(r"\bmaxLines\s*:")
ROW_START_RE = re.compile(r"\bRow\s*\(")


@dataclass
class Finding:
    severity: str
    file: str
    line: int
    button_count: int
    has_segmented_group: bool
    reason: str

    def format_line(self) -> str:
        return (
            f"[{self.severity}] {self.file}:{self.line} "
            f"(buttons={self.button_count}, segmented={self.has_segmented_group}) "
            f"- {self.reason}"
        )


def _extract_balanced_call(text: str, open_paren_idx: int) -> tuple[str, int]:
    depth = 0
    in_single = False
    in_double = False
    escape = False
    i = open_paren_idx
    n = len(text)
    while i < n:
        ch = text[i]
        if escape:
            escape = False
            i += 1
            continue
        if ch == "\\" and (in_single or in_double):
            escape = True
            i += 1
            continue
        if ch == "'" and not in_double:
            in_single = not in_single
        elif ch == '"' and not in_single:
            in_double = not in_double
        elif not in_single and not in_double:
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    return text[open_paren_idx : i + 1], i + 1
        i += 1
    return text[open_paren_idx:], n


def _has_nested_text_without_max_lines(row_block: str) -> bool:
    for match in EXPANDED_TEXT_RE.finditer(row_block):
        text_call_start = row_block.rfind("Text(", match.start(), match.end())
        if text_call_start == -1:
            continue
        paren_idx = row_block.find("(", text_call_start)
        text_block, _ = _extract_balanced_call(row_block, paren_idx)
        if not MAX_LINES_RE.search(text_block):
            return True
    return False


def scan_file(path: Path, repo_root: Path) -> list[Finding]:
    try:
        content = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return []

    findings: list[Finding] = []
    rel = path.relative_to(repo_root).as_posix()

    for match in ROW_START_RE.finditer(content):
        paren_idx = match.end() - 1
        row_block, _ = _extract_balanced_call(content, paren_idx)
        if len(row_block) > 6000:
            continue

        if not _has_nested_text_without_max_lines(row_block):
            continue

        button_count = len(BUTTON_RE.findall(row_block))
        has_segmented = bool(SEGMENTED_GROUP_RE.search(row_block))

        if button_count == 0 and not has_segmented:
            continue

        line_no = content.count("\n", 0, match.start()) + 1
        if (has_segmented and button_count >= 1) or button_count >= 3:
            severity = "CRITICAL"
            reason = (
                "Row 内含多按钮/分段按钮组与未设 maxLines 的 Expanded/Flexible(Text) 竞争宽度"
            )
        elif button_count == 2:
            severity = "HIGH"
            reason = "Row 内含 2 个按钮与未设 maxLines 的 Expanded/Flexible(Text) 同行"
        else:
            severity = "MEDIUM"
            reason = "Row 内按钮与未设 maxLines 的 Expanded/Flexible(Text) 同行"

        findings.append(
            Finding(
                severity=severity,
                file=rel,
                line=line_no,
                button_count=button_count,
                has_segmented_group=has_segmented,
                reason=reason,
            )
        )
    return findings


def iter_dart_files(repo_root: Path, roots: list[str]) -> list[Path]:
    files: list[Path] = []
    for root_str in roots:
        root = repo_root / root_str
        if not root.exists():
            continue
        if root.is_file() and root.suffix == ".dart":
            files.append(root)
            continue
        for p in root.rglob("*.dart"):
            if any(part in EXCLUDED_PATH_PARTS for part in p.parts):
                continue
            if p.name.endswith((".g.dart", ".freezed.dart")):
                continue
            files.append(p)
    return sorted(set(files))


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Static audit for silent squished text in Flutter Row widgets."
    )
    parser.add_argument(
        "--repo-root",
        type=Path,
        default=Path(__file__).resolve().parent.parent,
        help="Repository root directory.",
    )
    parser.add_argument(
        "--paths",
        nargs="*",
        default=DEFAULT_SCAN_ROOTS,
        help="Relative directories or Dart files to scan.",
    )
    parser.add_argument(
        "--strict",
        action="store_true",
        help="Exit non-zero if any CRITICAL finding is detected.",
    )
    parser.add_argument(
        "--max-critical",
        type=int,
        default=None,
        help="Optional threshold of allowed CRITICAL findings (fails if exceeded).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Emit findings as JSON.",
    )
    args = parser.parse_args()

    repo_root = args.repo_root.resolve()
    dart_files = iter_dart_files(repo_root, args.paths)
    findings: list[Finding] = []
    for f in dart_files:
        findings.extend(scan_file(f, repo_root))

    counts = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0}
    for item in findings:
        counts[item.severity] = counts.get(item.severity, 0) + 1

    if args.json:
        print(
            json.dumps(
                {
                    "scanned_files": len(dart_files),
                    "counts": counts,
                    "findings": [asdict(x) for x in findings],
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        print(
            f"Scanned {len(dart_files)} Dart files -> "
            f"CRITICAL={counts['CRITICAL']}, HIGH={counts['HIGH']}, MEDIUM={counts['MEDIUM']}"
        )
        for item in findings:
            print(item.format_line())

    if args.strict and counts["CRITICAL"] > 0:
        return 1
    if args.max_critical is not None and counts["CRITICAL"] > args.max_critical:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
