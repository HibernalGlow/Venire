#!/usr/bin/env python3
"""
Ptilo CMP (Kotlin) <-> Venire Flutter (Dart) Pure-Code AST Parity Verifier.

Parses real Kotlin (.kt) and Dart (.dart) source files without relying on text
descriptions or manual checklists:
  1. Extracts Kotlin enums, numeric/default constants, class methods, @Composable
     functions, and .testTag("...") interactive contract tags directly from
     vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui/.
  2. Extracts Dart enums, numeric/default constants, class methods, Widget
     classes, and ValueKey('...') interactive contract tags directly from
     flutter/packages/venire_* and flutter/modules/module_ptilo.
  3. Verifies 1:1 contract parity for every mapped domain (Workspace Bubbles,
     Quick Review, Stack Review Geometry, Bento Detail) directly against the
     live Kotlin AST (zero hardcoded expected values).
  4. Audits full UI module coverage across all Kotlin UI subdirectories.
"""

from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Set, Tuple


def strip_comments(src: str) -> str:
    """Strip // and /* */ comments while preserving string literals."""
    out: List[str] = []
    i = 0
    n = len(src)
    in_str: Optional[str] = None
    in_triple = False
    while i < n:
        ch = src[i]
        nxt = src[i + 1] if i + 1 < n else ""
        if in_str:
            out.append(ch)
            if ch == "\\" and i + 1 < n:
                out.append(src[i + 1])
                i += 2
                continue
            if in_triple:
                if src[i : i + 3] == in_str * 3:
                    out.append(src[i + 1 : i + 3])
                    i += 3
                    in_str = None
                    in_triple = False
                    continue
            elif ch == in_str:
                in_str = None
            i += 1
            continue
        if ch == "/" and nxt == "/":
            while i < n and src[i] != "\n":
                i += 1
            continue
        if ch == "/" and nxt == "*":
            i += 2
            while i + 1 < n and not (src[i] == "*" and src[i + 1] == "/"):
                i += 1
            i += 2
            continue
        if ch in ('"', "'"):
            if src[i : i + 3] == ch * 3:
                in_str = ch
                in_triple = True
                out.append(src[i : i + 3])
                i += 3
                continue
            in_str = ch
            in_triple = False
            out.append(ch)
            i += 1
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def find_matching_brace(src: str, open_idx: int, open_ch: str = "{", close_ch: str = "}") -> int:
    depth = 0
    i = open_idx
    n = len(src)
    in_str: Optional[str] = None
    while i < n:
        ch = src[i]
        if in_str:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue
        if ch in ('"', "'"):
            in_str = ch
            i += 1
            continue
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return n - 1


def norm_ident(name: str) -> str:
    """Normalize Kotlin UPPER_SNAKE_CASE and Dart lowerCamelCase for 1:1 matching."""
    return re.sub(r"[^a-z0-9]", "", name.lower())


def norm_tag(tag: str) -> str:
    """Normalize string interpolation placeholders ($x / ${expr}) for 1:1 testTag <-> ValueKey matching."""
    s = re.sub(r"\$\{[^}]+\}", "${*}", tag)
    s = re.sub(r"\$[A-Za-z_]\w*", "${*}", s)
    return s


def parse_numeric_expr(expr: str) -> Optional[float]:
    """Evaluate simple numeric literal expressions like 2L * 1024L * 1024L, 0.80f, or 12.dp."""
    cleaned = expr.strip()
    cleaned = re.sub(r"\b(\d+(?:\.\d+)?)\.(?:dp|sp)\b", r"\1", cleaned)
    cleaned = re.sub(r"\b(\d+(?:\.\d+)?)[fFdDlL]\b", r"\1", cleaned)
    cleaned = cleaned.replace("_", "")
    if not re.fullmatch(r"[\d\.\s\+\-\*\/\(\)]+", cleaned):
        return None
    try:
        val = eval(cleaned, {"__builtins__": None}, {})
        if isinstance(val, (int, float)):
            return float(val)
    except Exception:
        return None
    return None


@dataclass
class ExtractedAst:
    enums: Dict[str, List[str]] = field(default_factory=dict)
    constants: Dict[str, float] = field(default_factory=dict)
    class_methods: Dict[str, Set[str]] = field(default_factory=dict)
    top_functions: Set[str] = field(default_factory=set)
    test_tags: Set[str] = field(default_factory=set)
    composables_or_widgets: Set[str] = field(default_factory=set)
    files_scanned: int = 0


def extract_kotlin_ast(paths: List[Path]) -> ExtractedAst:
    ast = ExtractedAst()
    enum_re = re.compile(r"\benum\s+class\s+([A-Za-z_]\w*)[^{]*\{")
    class_re = re.compile(r"\b(?:data\s+|sealed\s+|open\s+|abstract\s+)?(?:class|object)\s+([A-Za-z_]\w*)")
    fun_re = re.compile(r"\bfun\s+(?:<[^>]+>\s+)?(?:[A-Za-z0-9_<>?,.\s]+\.)?([A-Za-z_]\w*)\s*\(")
    const_re = re.compile(
        r"\b(?:const\s+)?val\s+([A-Za-z_]\w*)\s*(?::\s*[A-Za-z0-9_<>?]+)?\s*=\s*([^\n;,)]+)"
    )
    tag_re = re.compile(r'\.testTag\(\s*"([^"]+)"\s*\)')
    comp_re = re.compile(r"@Composable[\s\S]{0,160}?\bfun\s+(?:<[^>]+>\s+)?([A-Za-z_]\w*)\s*\(")

    for path in paths:
        if not path.exists():
            continue
        ast.files_scanned += 1
        raw = path.read_text(encoding="utf-8", errors="ignore")
        src = strip_comments(raw)

        # 1. testTags
        for m in tag_re.finditer(src):
            ast.test_tags.add(m.group(1))

        # 2. @Composable functions
        for m in comp_re.finditer(src):
            ast.composables_or_widgets.add(m.group(1))

        # 3. Enums
        for m in enum_re.finditer(src):
            enum_name = m.group(1)
            body_end = find_matching_brace(src, m.end() - 1)
            body = src[m.end() : body_end]
            entries_part = body.split(";", 1)[0]
            entries: List[str] = []
            depth = 0
            token_buf: List[str] = []
            for ch in entries_part + ",":
                if ch in "([{":
                    depth += 1
                    token_buf.append(ch)
                elif ch in ")]}":
                    depth = max(0, depth - 1)
                    token_buf.append(ch)
                elif ch == "," and depth == 0:
                    item = "".join(token_buf).strip()
                    token_buf.clear()
                    if item:
                        em = re.match(r"^(?:@\w+(?:\([^)]*\))?\s*)*([A-Za-z_]\w*)", item)
                        if em:
                            entries.append(em.group(1))
                else:
                    token_buf.append(ch)
            if entries:
                ast.enums[enum_name] = entries

        # 4. Constants & default numeric fields
        for m in const_re.finditer(src):
            name = m.group(1)
            val = parse_numeric_expr(m.group(2))
            if val is not None:
                ast.constants[name] = val

        # 5. Classes and methods (skip balanced <...> and (...) primary constructors)
        for m in class_re.finditer(src):
            cls_name = m.group(1)
            cursor = m.end()
            n_src = len(src)
            brace_idx = -1
            while cursor < n_src:
                ch = src[cursor]
                if ch == "<":
                    cursor = find_matching_brace(src, cursor, "<", ">") + 1
                    continue
                if ch == "(":
                    cursor = find_matching_brace(src, cursor, "(", ")") + 1
                    continue
                if ch == "{":
                    brace_idx = cursor
                    break
                if ch == "\n" and (src[cursor + 1 :].startswith("fun ") or src[cursor + 1 :].startswith("class ") or src[cursor + 1 :].startswith("data class ") or src[cursor + 1 :].startswith("enum class ")):
                    break
                cursor += 1
            if brace_idx == -1:
                continue
            body_end = find_matching_brace(src, brace_idx)
            body = src[brace_idx + 1 : body_end]
            methods = ast.class_methods.setdefault(cls_name, set())
            for fm in fun_re.finditer(body):
                methods.add(fm.group(1))

        # 6. Top-level functions
        for fm in fun_re.finditer(src):
            ast.top_functions.add(fm.group(1))

    return ast


def extract_dart_ast(paths: List[Path]) -> ExtractedAst:
    ast = ExtractedAst()
    enum_re = re.compile(r"\benum\s+([A-Za-z_]\w*)[^{]*\{")
    class_re = re.compile(r"\b(?:abstract\s+|final\s+|base\s+|sealed\s+)*class\s+([A-Za-z_]\w*)[^{]*\{")
    const_re = re.compile(
        r"\b(?:static\s+)?const\s+(?:[A-Za-z0-9_<>?]+\s+)?([A-Za-z_]\w*)\s*=\s*([^;]+);"
    )
    default_param_re = re.compile(r"\bthis\.([A-Za-z_]\w*)\s*=\s*([^,)}\n]+)")
    key_re = re.compile(r"""(?:ValueKey|Key)\(\s*['"]([^'"]+)['"]\s*\)""")
    widget_re = re.compile(r"\bclass\s+([A-Za-z_]\w*)\s+extends\s+(?:StatelessWidget|StatefulWidget)\b")
    method_re = re.compile(
        r"(?:^|\n)\s*(?:@[A-Za-z0-9_()]+\s+)*(?:static\s+)?(?:Future<[^>]+>|[A-Za-z_][\w<>?,\s]*)\s+(?:get\s+)?([A-Za-z_]\w*)\s*(?:<[^>]+>)?\s*\("
    )
    dart_keywords = {
        "if", "for", "while", "switch", "catch", "return", "super", "this",
        "new", "const", "final", "var", "class", "enum", "assert",
    }

    for path in paths:
        if not path.exists():
            continue
        ast.files_scanned += 1
        raw = path.read_text(encoding="utf-8", errors="ignore")
        src = strip_comments(raw)

        # 1. Keys
        for m in key_re.finditer(src):
            ast.test_tags.add(m.group(1))

        # 2. Widgets
        for m in widget_re.finditer(src):
            ast.composables_or_widgets.add(m.group(1))

        # 3. Enums
        for m in enum_re.finditer(src):
            enum_name = m.group(1)
            body_end = find_matching_brace(src, m.end() - 1)
            body = src[m.end() : body_end]
            entries_part = body.split(";", 1)[0]
            entries: List[str] = []
            depth = 0
            token_buf: List[str] = []
            for ch in entries_part + ",":
                if ch in "([{":
                    depth += 1
                    token_buf.append(ch)
                elif ch in ")]}":
                    depth = max(0, depth - 1)
                    token_buf.append(ch)
                elif ch == "," and depth == 0:
                    item = "".join(token_buf).strip()
                    token_buf.clear()
                    if item:
                        em = re.match(r"^(?:@\w+(?:\([^)]*\))?\s*)*([a-zA-Z_]\w*)", item)
                        if em:
                            entries.append(em.group(1))
                else:
                    token_buf.append(ch)
            if entries:
                ast.enums[enum_name] = entries

        # 4. Constants & constructor default numeric values
        for m in const_re.finditer(src):
            val = parse_numeric_expr(m.group(2))
            if val is not None:
                ast.constants[m.group(1)] = val
        for m in default_param_re.finditer(src):
            val = parse_numeric_expr(m.group(2))
            if val is not None:
                ast.constants.setdefault(m.group(1), val)

        # 5. Classes and methods
        for m in class_re.finditer(src):
            cls_name = m.group(1)
            body_end = find_matching_brace(src, m.end() - 1)
            body = src[m.end() : body_end]
            methods = ast.class_methods.setdefault(cls_name, set())
            for fm in method_re.finditer(body):
                fn = fm.group(1)
                if fn not in dart_keywords and fn != cls_name:
                    methods.add(fn)

        # 6. Top-level functions
        for fm in method_re.finditer(src):
            fn = fm.group(1)
            if fn not in dart_keywords:
                ast.top_functions.add(fn)

    return ast


@dataclass
class ContractSpec:
    domain: str
    kotlin_files: List[str]
    dart_files: List[str]
    enum_map: Dict[str, str]  # KotlinEnum -> DartEnum
    required_constants: List[str]  # Kotlin constant names to match by normalized name + exact value
    required_methods: Dict[str, Tuple[str, List[str]]]  # KotlinClass -> (DartClass, [methodNames])
    required_top_functions: List[str]
    check_test_tags: bool = True
    excluded_test_tags: Set[str] = field(default_factory=set)
    enum_entry_aliases: Dict[Tuple[str, str], str] = field(default_factory=dict)


@dataclass
class ParityIssue:
    domain: str
    category: str
    symbol: str
    expected: str
    actual: str


def verify_contract(root: Path, spec: ContractSpec) -> Tuple[Dict, List[ParityIssue]]:
    kt_paths = [root / p for p in spec.kotlin_files]
    dart_paths: List[Path] = []
    for p in spec.dart_files:
        full = root / p
        if full.is_dir():
            dart_paths.extend(sorted(full.rglob("*.dart")))
        else:
            dart_paths.append(full)

    kt_ast = extract_kotlin_ast(kt_paths)
    dart_ast = extract_dart_ast(dart_paths)
    issues: List[ParityIssue] = []

    # 1. Enum 1:1 verification
    enums_checked = 0
    enums_matched = 0
    for kt_enum, dart_enum in spec.enum_map.items():
        enums_checked += 1
        kt_entries = kt_ast.enums.get(kt_enum)
        dart_entries = dart_ast.enums.get(dart_enum)
        if not kt_entries:
            issues.append(ParityIssue(spec.domain, "enum_source_missing", kt_enum, "present in Kotlin", "missing"))
            continue
        if not dart_entries:
            issues.append(ParityIssue(spec.domain, "enum_missing", dart_enum, f"{kt_enum}{kt_entries}", "missing"))
            continue
        dart_norm = [norm_ident(e) for e in dart_entries]
        missing = []
        for e in kt_entries:
            aliased = spec.enum_entry_aliases.get((kt_enum, e), e)
            if norm_ident(aliased) not in dart_norm:
                missing.append(e)
        if missing:
            issues.append(
                ParityIssue(
                    spec.domain,
                    "enum_entries_mismatch",
                    f"{kt_enum} -> {dart_enum}",
                    str(kt_entries),
                    f"{dart_entries} (missing: {missing})",
                )
            )
        else:
            enums_matched += 1

    # 2. Numeric constants exact equality
    kt_const_norm = {norm_ident(k): (k, v) for k, v in kt_ast.constants.items()}
    dart_const_norm = {norm_ident(k): (k, v) for k, v in dart_ast.constants.items()}
    consts_checked = 0
    consts_matched = 0
    for kt_const in spec.required_constants:
        consts_checked += 1
        nk = norm_ident(kt_const)
        if nk not in kt_const_norm:
            issues.append(ParityIssue(spec.domain, "const_source_missing", kt_const, "present in Kotlin", "missing"))
            continue
        kt_name, kt_val = kt_const_norm[nk]
        if nk not in dart_const_norm:
            issues.append(ParityIssue(spec.domain, "const_missing", kt_name, str(kt_val), "missing in Dart"))
            continue
        dart_name, dart_val = dart_const_norm[nk]
        if not math.isclose(kt_val, dart_val, rel_tol=1e-6, abs_tol=1e-6):
            issues.append(
                ParityIssue(
                    spec.domain,
                    "const_value_mismatch",
                    f"{kt_name} -> {dart_name}",
                    str(kt_val),
                    str(dart_val),
                )
            )
        else:
            consts_matched += 1

    # 3. State machine & controller methods
    methods_checked = 0
    methods_matched = 0
    for kt_cls, (dart_cls, required_fns) in spec.required_methods.items():
        kt_fns = {norm_ident(f) for f in kt_ast.class_methods.get(kt_cls, set())}
        dart_fns = {norm_ident(f) for f in dart_ast.class_methods.get(dart_cls, set())}
        for fn in required_fns:
            methods_checked += 1
            nfn = norm_ident(fn)
            if nfn not in kt_fns:
                issues.append(ParityIssue(spec.domain, "method_source_missing", f"{kt_cls}.{fn}", "in Kotlin", "missing"))
                continue
            if nfn not in dart_fns:
                issues.append(
                    ParityIssue(
                        spec.domain,
                        "method_missing",
                        f"{kt_cls}.{fn} -> {dart_cls}",
                        fn,
                        "missing in Dart",
                    )
                )
            else:
                methods_matched += 1

    for fn in spec.required_top_functions:
        methods_checked += 1
        nfn = norm_ident(fn)
        kt_all = {norm_ident(f) for f in kt_ast.top_functions}
        dart_all = {norm_ident(f) for f in dart_ast.top_functions} | {
            norm_ident(f) for s in dart_ast.class_methods.values() for f in s
        }
        if nfn not in kt_all:
            issues.append(ParityIssue(spec.domain, "func_source_missing", fn, "in Kotlin", "missing"))
            continue
        if nfn not in dart_all:
            issues.append(ParityIssue(spec.domain, "func_missing", fn, fn, "missing in Dart"))
        else:
            methods_matched += 1

    # 4. Interactive testTag <-> ValueKey 1:1 verification
    tags_checked = 0
    tags_matched = 0
    if spec.check_test_tags:
        dart_norm_tags = {norm_tag(t) for t in dart_ast.test_tags}
        expected_tags = sorted(kt_ast.test_tags - spec.excluded_test_tags)
        for tag in expected_tags:
            tags_checked += 1
            if norm_tag(tag) not in dart_norm_tags:
                issues.append(
                    ParityIssue(
                        spec.domain,
                        "test_tag_missing",
                        tag,
                        f'testTag("{tag}")',
                        "missing ValueKey in Dart",
                    )
                )
            else:
                tags_matched += 1

    summary = {
        "domain": spec.domain,
        "kotlin_files": kt_ast.files_scanned,
        "dart_files": dart_ast.files_scanned,
        "enums": f"{enums_matched}/{enums_checked}",
        "constants": f"{consts_matched}/{consts_checked}",
        "methods": f"{methods_matched}/{methods_checked}",
        "test_tags": f"{tags_matched}/{tags_checked}",
        "issues_count": len(issues),
        "passed": len(issues) == 0,
    }
    return summary, issues


def scan_full_cmp_inventory(root: Path) -> Dict[str, Dict[str, int]]:
    ui_root = root / "vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui"
    buckets: Dict[str, List[Path]] = {}
    for kt in sorted(ui_root.rglob("*.kt")):
        rel = kt.relative_to(ui_root)
        bucket = rel.parts[0] if len(rel.parts) > 1 else "(root)"
        buckets.setdefault(bucket, []).append(kt)

    inventory: Dict[str, Dict[str, int]] = {}
    for bucket, files in sorted(buckets.items()):
        ast = extract_kotlin_ast(files)
        inventory[bucket] = {
            "files": len(files),
            "composables": len(ast.composables_or_widgets),
            "enums": len(ast.enums),
            "test_tags": len(ast.test_tags),
        }
    return inventory


def build_contracts() -> List[ContractSpec]:
    ui = "vendor/ptilo/shared/src/commonMain/kotlin/org/nsh07/pomodoro/ui"
    return [
        ContractSpec(
            domain="workspace_bubbles",
            kotlin_files=[
                f"{ui}/workspace/ArtistWorkspaceState.kt",
                f"{ui}/workspace/WorkspaceRetentionPolicy.kt",
                f"{ui}/workspace/PtiloWorkspaceBubbleBar.kt",
                f"{ui}/workspace/PtiloFloatingWorkspaceBubble.kt",
                f"{ui}/workspace/PtiloWorkspaceFloatingStage.kt",
                f"{ui}/workspace/PtiloWorkspaceContextBottomBar.kt",
                f"{ui}/workspace/PtiloBubbleAvatar.kt",
                f"{ui}/workspace/PtiloSidebarWorkspaceBubbles.kt",
            ],
            dart_files=[
                "flutter/packages/venire_workspace_bubbles/lib",
            ],
            enum_map={
                "BubbleBarVisualState": "BubbleBarVisualState",
                "WorkspaceWindowMode": "WorkspaceWindowMode",
                "WorkspaceKind": "WorkspaceBubbleKind",
                "SpecialPanelKind": "SpecialPanelKind",
            },
            required_constants=[
                "MAX_VISIBLE_EXPANDED",
                "MAX_VISIBLE_COLLAPSED",
                "LRU_ACTIVE_LIMIT",
                "DEFAULT_WORKSPACE_BASE_BYTES",
                "DEFAULT_MAX_RETAINED_CACHE_BYTES",
                "DEFAULT_HIGH_MEMORY_RATIO",
                "DEFAULT_HIGH_MEMORY_LIVE_COUNT",
                "DEFAULT_CRITICAL_MEMORY_RATIO",
                "DEFAULT_CRITICAL_MEMORY_LIVE_COUNT",
            ],
            required_methods={
                "WorkspaceManager": (
                    "WorkspaceBubbleController",
                    [
                        "visibleCollapsedBubbles",
                        "visibleExpandedBubbles",
                        "overflowWorkspaces",
                        "openArtist",
                        "openNovel",
                        "openNovelSeries",
                        "openSpecialPanel",
                        "selectWorkspace",
                        "setWindowMode",
                        "toggleFloatingMode",
                        "collapseToFeed",
                        "pinWorkspaceAsBubble",
                        "navigateBackInWorkspace",
                        "dismissWorkspace",
                        "setBarState",
                        "toggleOverflow",
                        "reportWorkspaceUsage",
                        "trimUnderMemoryPressure",
                        "liveWorkspaceCount",
                        "estimatedRetainedCacheBytes",
                        "consumeWakeupMessage",
                    ],
                ),
            },
            required_top_functions=[
                "estimateArtistWorkspaceBytes",
                "estimateNovelWorkspaceBytes",
                "estimateSpecialPanelBytes",
                "computeDormantWorkspaceIds",
            ],
            check_test_tags=True,
        ),
        ContractSpec(
            domain="quick_review",
            kotlin_files=[
                f"{ui}/quickreview/QuickReviewModels.kt",
                f"{ui}/quickreview/QuickReviewPreferences.kt",
                f"{ui}/quickreview/QuickReviewReset.kt",
                f"{ui}/quickreview/QuickReviewPage.kt",
                f"{ui}/quickreview/QuickReviewBottomBar.kt",
                f"{ui}/quickreview/QuickReviewOptionsPanel.kt",
                f"{ui}/quickreview/QuickReviewSettings.kt",
            ],
            dart_files=[
                "flutter/packages/venire_quick_review/lib",
                "flutter/modules/module_ptilo/lib/src/ptilo_quick_review_stage.dart",
                "flutter/modules/module_ptilo/lib/src/ptilo_quick_review_page.dart",
            ],
            enum_map={
                "QuickReviewReadState": "QuickReviewReadState",
                "QuickReviewLayout": "QuickReviewLayout",
                "QuickReviewSource": "QuickReviewSource",
                "QuickReviewMedia": "QuickReviewMedia",
                "QuickReviewResetScope": "QuickReviewResetScope",
                "QuickReviewAction": "QuickReviewAction",
            },
            required_constants=[
                "batchSize",
            ],
            required_methods={},
            required_top_functions=[
                "parseReviewSize",
            ],
            check_test_tags=True,
        ),
        ContractSpec(
            domain="stack_review_geometry",
            kotlin_files=[
                f"{ui}/quickreview/stack/StackReviewModels.kt",
                f"{ui}/quickreview/stack/StackGeometry.kt",
                "vendor/ptilo/core/domain/src/commonMain/kotlin/org/ptilo/core/domain/Models.kt",
            ],
            dart_files=[
                "flutter/packages/venire_quick_review/lib/src/stack_review_geometry.dart",
            ],
            enum_map={
                "ReviewPhase": "ReviewPhase",
                "SettleTarget": "SettleTarget",
            },
            enum_entry_aliases={
                # Dart reserved keywords (`return`, `switch`) require escaped enum identifiers
                ("SettleTarget", "Return"): "returnToCollapsed",
                ("SettleTarget", "Switch"): "switchNext",
                ("SettleTarget", "Expand"): "expandStack",
            },
            required_constants=[
                "switchThresholdFraction",
                "expandThresholdFraction",
                "switchVelocityPxPerSec",
                "peekDistanceDp",
                "peekDecayRatio",
                "visibleBackgroundCards",
                "expandedCardHeightFraction",
                "expandedCardSpacingDp",
                "expandSmoothstepStart",
                "springDampingRatio",
                "springStiffness",
            ],
            required_methods={
                "StackGeometry": (
                    "StackGeometry",
                    [
                        "computeMetrics",
                        "computeDragProgress",
                        "applyRubberBand",
                        "smoothstep",
                        "lerp",
                        "resolveSettleTarget",
                        "collapsedOffsetY",
                        "expandedOffsetY",
                        "computeCardGeometry",
                    ],
                ),
            },
            required_top_functions=[],
            check_test_tags=False,
        ),
    ]


def render_markdown(
    summaries: List[Dict],
    issues: List[ParityIssue],
    inventory: Dict[str, Dict[str, int]],
) -> str:
    lines: List[str] = []
    lines.append("# Ptilo CMP ↔ Flutter Pure-Code AST Parity Report")
    lines.append("")
    total_domains = len(summaries)
    passed_domains = sum(1 for s in summaries if s["passed"])
    lines.append(
        f"- **Verified Domains**: {passed_domains}/{total_domains} PASS ({len(issues)} total AST discrepancies)"
    )
    lines.append("")
    lines.append("| Domain | KT Files | Dart Files | Enums | Constants | Methods | testTag ↔ ValueKey | Status |")
    lines.append("| :--- | ---: | ---: | :---: | :---: | :---: | :---: | :--- |")
    for s in summaries:
        status = "**PASS**" if s["passed"] else f"**FAIL ({s['issues_count']})**"
        lines.append(
            f"| `{s['domain']}` | {s['kotlin_files']} | {s['dart_files']} | "
            f"{s['enums']} | {s['constants']} | {s['methods']} | {s['test_tags']} | {status} |"
        )

    if issues:
        lines.append("")
        lines.append("## AST Discrepancies")
        for iss in issues:
            lines.append(
                f"- **[{iss.domain} · {iss.category}]** `{iss.symbol}` — expected `{iss.expected}`, actual `{iss.actual}`"
            )

    lines.append("")
    lines.append("## Full Ptilo CMP UI Inventory (360 Kotlin UI Files)")
    total_files = sum(v["files"] for v in inventory.values())
    total_comp = sum(v["composables"] for v in inventory.values())
    total_tags = sum(v["test_tags"] for v in inventory.values())
    lines.append(
        f"- **Total**: {total_files} Kotlin UI files, {total_comp} `@Composable` functions, {total_tags} `.testTag(...)` anchors"
    )
    lines.append("")
    lines.append("| CMP UI Module | Files | @Composable | Enums | testTags |")
    lines.append("| :--- | ---: | ---: | ---: | ---: |")
    for bucket, stats in inventory.items():
        lines.append(
            f"| `{bucket}` | {stats['files']} | {stats['composables']} | {stats['enums']} | {stats['test_tags']} |"
        )
    return "\n".join(lines) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description="Ptilo CMP <-> Flutter Pure-Code AST Parity Gate")
    parser.add_argument("--root", default=".", help="Venire repo root")
    parser.add_argument("--report-md", default="build/ast_parity_report.md")
    parser.add_argument("--report-json", default="build/ast_parity_report.json")
    parser.add_argument("--strict", action="store_true", help="Exit 1 if any contract discrepancy exists")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    summaries: List[Dict] = []
    all_issues: List[ParityIssue] = []

    for spec in build_contracts():
        summary, issues = verify_contract(root, spec)
        summaries.append(summary)
        all_issues.extend(issues)

    inventory = scan_full_cmp_inventory(root)
    md = render_markdown(summaries, all_issues, inventory)

    md_path = root / args.report_md
    md_path.parent.mkdir(parents=True, exist_ok=True)
    md_path.write_text(md, encoding="utf-8")

    json_path = root / args.report_json
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(
        json.dumps(
            {
                "summaries": summaries,
                "issues": [iss.__dict__ for iss in all_issues],
                "inventory": inventory,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    print(md)
    if args.strict and all_issues:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
