#!/usr/bin/env python3
"""
Venire Ptilo Anti-Hallucination Migration Ledger & Mechanical Verifier.

Prevents false "migration complete" claims by cross-checking
`docs/PTILO_MIGRATION_LEDGER.json` directly against live Kotlin sources in
`vendor/ptilo` and live Dart sources/tests in `vendor/ptilo/flutter/`:
  1. Auto-discovers all `PtiloSettingSection` enum entries (17) from
     `PtiloSettingsScreen.kt` and all `MeWidgetIds` (9) from
     `PtiloMeWidgetCatalog.kt`, failing if any are missing from the ledger.
  2. Counts real Kotlin UI files/lines (`commonMain/ui` + `androidJvmMain`)
     vs Dart `vendor/ptilo/flutter/lib` files/lines.
  3. For every ledger item marked `VERIFIED`, mechanically verifies:
     - All `dart_files` exist and are non-empty.
     - All `required_dart_symbols` exist in the listed Dart files.
     - All `required_bridge_calls` exist in the listed Dart files (or
       `vendor/ptilo/flutter/lib`), preventing fake local-only UI stubs.
     - All `test_files` exist and contain every `required_test_anchors`.
  4. Prints an un-fakeable `VERIFIED / TOTAL` scoreboard by category.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Set, Tuple

PTILO_FLUTTER_LIB = "vendor/ptilo/flutter/lib"
VALID_STATUSES = ("NOT_STARTED", "SKELETON", "PARTIAL", "VERIFIED")


def count_lines(paths: List[Path]) -> int:
    total = 0
    for p in paths:
        if p.is_file():
            with p.open("r", encoding="utf-8", errors="ignore") as f:
                total += sum(1 for _ in f)
    return total


def extract_kotlin_enum_entries(kt_file: Path, enum_name: str) -> List[str]:
    if not kt_file.is_file():
        return []
    text = kt_file.read_text(encoding="utf-8", errors="ignore")
    m = re.search(rf"\benum\s+class\s+{re.escape(enum_name)}\b[^{{]*\{{", text)
    if not m:
        return []
    start = m.end()
    # Find semicolon separating enum entries from methods
    semi = text.find(";", start)
    block = text[start:semi] if semi != -1 else text[start:]
    entries: List[str] = []
    depth = 0
    buf: List[str] = []
    for ch in block + ",":
        if ch in "([{":
            depth += 1
            buf.append(ch)
        elif ch in ")]}":
            depth = max(0, depth - 1)
            buf.append(ch)
        elif ch == "," and depth == 0:
            item = "".join(buf).strip()
            buf.clear()
            if item:
                em = re.match(r"^(?:@\w+(?:\([^)]*\))?\s*)*([A-Z][A-Z0-9_]*)\b", item)
                if em:
                    entries.append(em.group(1))
        else:
            buf.append(ch)
    return entries


def extract_me_widget_ids(kt_file: Path) -> List[str]:
    if not kt_file.is_file():
        return []
    text = kt_file.read_text(encoding="utf-8", errors="ignore")
    return re.findall(r'const\s+val\s+[A-Z0-9_]+\s*=\s*"([^"]+)"', text)


def count_settings_domain_fields(domain_dir: Path) -> Tuple[int, int]:
    """Return (group_file_count, leaf_val_field_count) in PtiloSettings domain files."""
    if not domain_dir.is_dir():
        return (0, 0)
    files = sorted(domain_dir.glob("*Settings.kt"))
    val_count = 0
    for f in files:
        if f.name == "PtiloSettings.kt":
            continue
        txt = f.read_text(encoding="utf-8", errors="ignore")
        # Ledger IDs use one entry per (settings file, field name).
        fields = re.findall(r"^\s*val\s+([a-zA-Z_]\w*)\s*:", txt, re.MULTILINE)
        val_count += len(set(fields))
    return (max(0, len(files) - 1), val_count)


def verify_ledger(root: Path, ledger_path: Path, strict_claims: bool) -> Tuple[int, str]:
    ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
    items: List[Dict] = ledger.get("items", [])
    errors: List[str] = []
    warnings: List[str] = []

    # 1. Live Kotlin AST discovery (anti-omission check)
    settings_screen_kt = (
        root
        / "vendor/ptilo/shared/src/androidJvmMain/kotlin/org/nsh07/pomodoro/ui/PtiloSettingsScreen.kt"
    )
    me_catalog_kt = (
        root
        / "vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/widgets/PtiloMeWidgetCatalog.kt"
    )
    domain_dir = (
        root / "vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain"
    )

    kt_setting_sections = extract_kotlin_enum_entries(
        settings_screen_kt, "PtiloSettingSection"
    )
    kt_me_widgets = extract_me_widget_ids(me_catalog_kt)
    settings_group_count, settings_field_count = count_settings_domain_fields(domain_dir)

    item_ids: Set[str] = {it["id"] for it in items}
    for sec in kt_setting_sections:
        expected_id = f"settings.section.{sec.lower()}"
        if expected_id not in item_ids:
            errors.append(
                f"[OMISSION] 原版 PtiloSettingSection.{sec} 未登记在账本中 (期望 id: {expected_id})"
            )
    for wid in kt_me_widgets:
        expected_id = f"me.widget.{wid}"
        if expected_id not in item_ids:
            errors.append(
                f"[OMISSION] 原版 MeWidgetIds.{wid} 未登记在账本中 (期望 id: {expected_id})"
            )

    # 2. Verify every item's schema & claims
    ptilo_flutter_dart_files = list((root / PTILO_FLUTTER_LIB).rglob("*.dart"))
    ptilo_flutter_all_text = "\n".join(
        p.read_text(encoding="utf-8", errors="ignore") for p in ptilo_flutter_dart_files
    )

    by_category: Dict[str, Dict[str, int]] = {}
    status_totals: Dict[str, int] = {s: 0 for s in VALID_STATUSES}

    for it in items:
        item_id = it.get("id", "<missing>")
        cat = it.get("category", "uncategorized")
        status = it.get("status", "NOT_STARTED")
        if status not in VALID_STATUSES:
            errors.append(f"[SCHEMA] {item_id}: 非法状态 {status}")
            continue

        status_totals[status] += 1
        cat_bucket = by_category.setdefault(
            cat, {s: 0 for s in VALID_STATUSES} | {"total": 0}
        )
        cat_bucket[status] += 1
        cat_bucket["total"] += 1

        # Verify source Kotlin files exist
        for kt_rel in it.get("kotlin_sources", []):
            if not (root / kt_rel).exists():
                warnings.append(f"[SOURCE_MISSING] {item_id}: 找不到源码 {kt_rel}")

        dart_files = it.get("dart_files", [])
        if status in ("PARTIAL", "VERIFIED") and not dart_files:
            errors.append(f"[NO_DART] {item_id} 标为 {status} 但未声明任何 dart_files")

        combined_dart = ""
        for d_rel in dart_files:
            dp = root / d_rel
            if not dp.is_file():
                errors.append(f"[DART_MISSING] {item_id}: 找不到目标文件 {d_rel}")
            else:
                txt = dp.read_text(encoding="utf-8", errors="ignore")
                if not txt.strip():
                    errors.append(f"[DART_EMPTY] {item_id}: 文件为空 {d_rel}")
                combined_dart += "\n" + txt

        if status == "VERIFIED":
            req_syms = it.get("required_dart_symbols", [])
            if not req_syms:
                errors.append(
                    f"[WEAK_CLAIM] {item_id} 标为 VERIFIED 但未声明 required_dart_symbols"
                )
            for sym in req_syms:
                if not re.search(rf"\b{re.escape(sym)}\b", combined_dart):
                    errors.append(
                        f"[SYMBOL_MISSING] {item_id}: VERIFIED 声明符号 `{sym}` 未出现在 {dart_files}"
                    )

            bridge_calls = it.get("required_bridge_calls", [])
            if it.get("requires_backend", True) and not bridge_calls:
                errors.append(
                    f"[UNWIRED_BRIDGE] {item_id}: 标为 VERIFIED 且需要后端接线，但未声明 required_bridge_calls"
                )
            for call in bridge_calls:
                if call not in combined_dart and call not in ptilo_flutter_all_text:
                    errors.append(
                        f"[UNWIRED_BRIDGE] {item_id}: 未找到后端桥接调用 `{call}`（禁止假 UI 标 VERIFIED）"
                    )

            test_files = it.get("test_files", [])
            test_anchors = it.get("required_test_anchors", [])
            if not test_files or not test_anchors:
                errors.append(
                    f"[NO_TEST] {item_id} 标为 VERIFIED 但未绑定 test_files 与 required_test_anchors"
                )
            test_text = ""
            for t_rel in test_files:
                tp = root / t_rel
                if not tp.is_file():
                    errors.append(f"[TEST_MISSING] {item_id}: 找不到测试文件 {t_rel}")
                else:
                    test_text += "\n" + tp.read_text(encoding="utf-8", errors="ignore")
            for anchor in test_anchors:
                if anchor not in test_text:
                    errors.append(
                        f"[TEST_ANCHOR_MISSING] {item_id}: 测试文件缺少断言锚点 `{anchor}`"
                    )

            parity_evidence = it.get("parity_evidence", [])
            if not parity_evidence:
                errors.append(
                    f"[CHECK3_PARITY] {item_id}: 标为 VERIFIED 但缺少 parity_evidence（结构/视觉对账报告）"
                )
            else:
                for p_rel in parity_evidence:
                    if not (root / p_rel).is_file():
                        errors.append(
                            f"[CHECK3_PARITY] {item_id}: 对账证据文件不存在 `{p_rel}`"
                        )

            kind = it.get("kind", "")
            if kind in ("screen", "settings_pane", "dialog", "widget"):
                shot = it.get("screenshot_evidence")
                if not isinstance(shot, dict):
                    errors.append(
                        f"[CHECK4_SCREENSHOT] {item_id} ({kind}): 标为 VERIFIED 但缺少 screenshot_evidence（需含 baseline 与 venire 截图路径）"
                    )
                else:
                    for field in ("baseline", "venire"):
                        rel = str(shot.get(field, "") or "").strip()
                        if not rel:
                            errors.append(
                                f"[CHECK4_SCREENSHOT] {item_id}: screenshot_evidence.{field} 不能为空"
                            )
                            continue
                        if not rel.lower().endswith((".png", ".jpg", ".jpeg", ".webp")):
                            errors.append(
                                f"[CHECK4_SCREENSHOT] {item_id}: screenshot_evidence.{field} 必须为图片文件，当前 `{rel}`"
                            )
                            continue
                        img_path = root / rel
                        if not img_path.is_file() or img_path.stat().st_size <= 0:
                            errors.append(
                                f"[CHECK4_SCREENSHOT] {item_id}: 截图文件不存在或为空 `{rel}`"
                            )

    # 3. Real codebase line-count reality check
    kt_common_ui = list(
        (
            root / "vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui"
        ).rglob("*.kt")
    )
    kt_android_jvm = list(
        (root / "vendor/ptilo/shared/src/androidJvmMain").rglob("*.kt")
    )
    kt_total_files = len(kt_common_ui) + len(kt_android_jvm)
    kt_total_lines = count_lines(kt_common_ui) + count_lines(kt_android_jvm)
    dart_total_files = len(ptilo_flutter_dart_files)
    dart_total_lines = count_lines(ptilo_flutter_dart_files)

    total_items = len(items)
    verified_items = status_totals["VERIFIED"]
    pct = (verified_items / total_items * 100.0) if total_items else 0.0

    # 4. Render markdown report
    lines: List[str] = [
        "# Venire Ptilo 防幻觉迁移账本实测报告",
        "",
        f"- **总验收进度（仅计 VERIFIED）**：**{verified_items} / {total_items} ({pct:.1f}%)**",
        f"- **状态分布**：`VERIFIED` {status_totals['VERIFIED']} · `PARTIAL` {status_totals['PARTIAL']} · `SKELETON` {status_totals['SKELETON']} · `NOT_STARTED` {status_totals['NOT_STARTED']}",
        f"- **原版 Kotlin UI 实测**：{kt_total_files} 文件 / {kt_total_lines:,} 行（含 `PtiloSettingSection` {len(kt_setting_sections)} 分区、`MeWidgetIds` {len(kt_me_widgets)} 小组件、`PtiloSettings` {settings_group_count} 独立分组文件 / {settings_field_count} 字段）",
        f"- **Venire `{PTILO_FLUTTER_LIB}` 实测**：{dart_total_files} 文件 / {dart_total_lines:,} 行",
        f"- **门禁校验错误**：{len(errors)} 项（警告 {len(warnings)} 项）",
        "",
        "| 模块分类 | VERIFIED | PARTIAL | SKELETON | NOT_STARTED | 小计 |",
        "| :--- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for cat in sorted(by_category.keys()):
        b = by_category[cat]
        lines.append(
            f"| `{cat}` | {b['VERIFIED']} | {b['PARTIAL']} | {b['SKELETON']} | {b['NOT_STARTED']} | {b['total']} |"
        )

    if errors:
        lines.extend(["", "## 门禁失败项（禁止宣称完成）"])
        for e in errors:
            lines.append(f"- {e}")
    if warnings:
        lines.extend(["", "## 警告"])
        for w in warnings:
            lines.append(f"- {w}")

    report = "\n".join(lines) + "\n"
    exit_code = 1 if (strict_claims and errors) else 0
    return exit_code, report


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Venire Ptilo Anti-Hallucination Migration Ledger Verifier"
    )
    parser.add_argument("--root", default=".", help="Venire repo root")
    parser.add_argument(
        "--ledger", default="docs/PTILO_MIGRATION_LEDGER.json", help="Ledger JSON path"
    )
    parser.add_argument(
        "--report",
        default="build/migration_ledger_report.md",
        help="Markdown report output path",
    )
    parser.add_argument(
        "--strict-claims",
        action="store_true",
        help="Exit 1 if any omission or invalid VERIFIED claim is detected",
    )
    args = parser.parse_args()

    root = Path(args.root).resolve()
    ledger_path = root / args.ledger
    if not ledger_path.is_file():
        print(f"ERROR: 账本文件不存在: {ledger_path}", file=sys.stderr)
        return 2

    code, report = verify_ledger(root, ledger_path, strict_claims=args.strict_claims)
    report_path = root / args.report
    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(report, encoding="utf-8")
    print(report)
    return code


if __name__ == "__main__":
    sys.exit(main())
