#!/usr/bin/env python3
"""
General-purpose NSH UI recapture & 4-panel parity harness for Venire/Ptilo.

Features:
- Checks `.nsh/rust/.describe.lock` holders before running; optional `--force-unlock`
  cleanly terminates stale/blocking lock holders (SIGTERM -> SIGKILL).
- Runs one or more `nsh test --offline <Showcase.test.tsx>` targets inside
  `nsh/workbench` with `CARGO_TARGET_DIR=<repo>/nsh/workbench/target`.
- Automatically computes 4-panel parity (`Flutter Latest | NSH 0.11 | 50/50 Overlay |
  4x Diff Heatmap`) via `compare_parity.py` (or group matrix scripts) and prints a
  pass/fail summary against `--threshold` (default: 95.0%).
- Optionally saves a structured JSON report via `--json-out` for handoffs/ledger.

Examples:
  python3 nsh/migration/tools/recapture_ui.py --group A --force-unlock
  python3 nsh/migration/tools/recapture_ui.py --group B --skip-compare
  python3 nsh/migration/tools/recapture_ui.py --test TopBarShowcase.test.tsx \
      --pair ptilo_topbar_energy_dark.png:ptilo_topbar_energy_dark.png:"TopBar Dark"
  python3 nsh/migration/tools/recapture_ui.py --group A --compare-only
"""

from __future__ import annotations

import argparse
import json
import os
import re
import signal
import subprocess
import sys
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Sequence, Tuple

SCRIPT_DIR = Path(__file__).resolve().parent
NSH_ROOT = SCRIPT_DIR.parent.parent
WORKBENCH_DIR = NSH_ROOT / "workbench"
SCREENSHOTS_ROOT = NSH_ROOT / "migration" / "screenshots"
LOCK_FILE = WORKBENCH_DIR / ".nsh" / "rust" / ".describe.lock"

sys.path.insert(0, str(SCRIPT_DIR))
try:
    from compare_parity import make_comparison
except ImportError:
    make_comparison = None  # type: ignore[assignment]


@dataclass(frozen=True)
class GroupPreset:
    key: str
    test_file: str
    compare_script: Optional[str] = None
    pairs: Tuple[Tuple[str, str, str], ...] = ()
    motion_script: Optional[str] = None


PRESETS: Dict[str, GroupPreset] = {
    "A": GroupPreset(
        key="A",
        test_file="SidebarShowcase.test.tsx",
        compare_script="run_sidebar_matrix_compare.py",
    ),
    "B": GroupPreset(
        key="B",
        test_file="BubblesShowcase.test.tsx",
        pairs=(
            ("venire_bubbles_energy_dark.png", "venire_bubbles_energy_dark.png", "Bubbles Energy Dark"),
            ("venire_bubbles_energy_light.png", "venire_bubbles_energy_light.png", "Bubbles Energy Light"),
        ),
    ),
    "C": GroupPreset(
        key="C",
        test_file="TopBarShowcase.test.tsx",
        pairs=(
            ("ptilo_topbar_energy_dark.png", "ptilo_topbar_energy_dark.png", "TopBar Energy Dark"),
            ("ptilo_topbar_energy_light.png", "ptilo_topbar_energy_light.png", "TopBar Energy Light"),
        ),
    ),
    "D": GroupPreset(
        key="D",
        test_file="FeedCardsShowcase.test.tsx",
        pairs=(
            ("ptilo_feed_cards_dark.png", "ptilo_feed_cards_dark.png", "FeedCards Dark"),
            ("ptilo_feed_cards_light.png", "ptilo_feed_cards_light.png", "FeedCards Light"),
        ),
    ),
    "F": GroupPreset(
        key="F",
        test_file="DetailParityShowcase.test.tsx",
        pairs=(
            ("ptilo_detail_real_wide_dark.png", "ptilo_detail_real_wide_dark.png", "Detail Wide Dark"),
            ("ptilo_detail_real_energy_dark.png", "ptilo_detail_real_energy_dark.png", "Detail Energy Dark"),
            ("ptilo_detail_real_energy_light.png", "ptilo_detail_real_energy_light.png", "Detail Energy Light"),
        ),
    ),
    "G": GroupPreset(
        key="G",
        test_file="SearchWorkspaceShowcase.test.tsx",
        pairs=(
            ("ptilo_search_energy_dark.png", "ptilo_search_energy_dark.png", "Search Energy Dark"),
            ("ptilo_search_energy_light.png", "ptilo_search_energy_light.png", "Search Energy Light"),
        ),
    ),
    "RANKING": GroupPreset(
        key="RANKING",
        test_file="LocalRankingShowcase.test.tsx",
        pairs=(
            ("ptilo_local_ranking_dark.png", "ptilo_local_ranking_dark.png", "LocalRanking Dark"),
            ("ptilo_local_ranking_light.png", "ptilo_local_ranking_light.png", "LocalRanking Light"),
        ),
    ),
    "EXPRESSIVE": GroupPreset(
        key="EXPRESSIVE",
        test_file="",
        compare_script="run_expressive_matrix_compare.py",
    ),
}


def find_lock_holders(lock_path: Path) -> List[int]:
    if not lock_path.exists():
        return []
    try:
        res = subprocess.run(
            ["lsof", "-t", str(lock_path)],
            capture_output=True,
            text=True,
            check=False,
        )
    except FileNotFoundError:
        return []
    pids: List[int] = []
    for tok in res.stdout.split():
        if tok.isdigit():
            pid = int(tok)
            if pid != os.getpid() and pid not in pids:
                pids.append(pid)
    return pids


def describe_pid(pid: int) -> str:
    res = subprocess.run(
        ["ps", "-o", "pid=,ppid=,command=", "-p", str(pid)],
        capture_output=True,
        text=True,
        check=False,
    )
    return res.stdout.strip() or f"pid={pid}"


def release_lock(lock_path: Path, force: bool, wait_secs: int = 2) -> bool:
    pids = find_lock_holders(lock_path)
    if not pids:
        print(f"[LOCK] free ({lock_path.name})")
        return True

    print(f"[LOCK] {len(pids)} holder(s) on {lock_path}:")
    for pid in pids:
        print(f"  - {describe_pid(pid)}")

    if not force:
        print("[LOCK] refusing to kill without --force-unlock")
        return False

    for pid in pids:
        try:
            os.kill(pid, signal.SIGTERM)
            print(f"[LOCK] sent SIGTERM to {pid}")
        except ProcessLookupError:
            pass
        except PermissionError as exc:
            print(f"[LOCK] permission denied killing {pid}: {exc}")

    time.sleep(wait_secs)
    remaining = find_lock_holders(lock_path)
    if remaining:
        for pid in remaining:
            try:
                os.kill(pid, signal.SIGKILL)
                print(f"[LOCK] sent SIGKILL to {pid}")
            except ProcessLookupError:
                pass
        time.sleep(1)

    still = find_lock_holders(lock_path)
    if still:
        print(f"[LOCK] STILL HELD by: {still}")
        return False
    print("[LOCK] released cleanly")
    return True


def build_nsh_env(cargo_target_dir: str) -> Dict[str, str]:
    env = os.environ.copy()
    home = env.get("HOME") or str(Path.home())
    extra_paths = [
        f"{home}/.nsh/bin",
        f"{home}/.local/bin",
        f"{home}/.rustup/toolchains/nightly-aarch64-apple-darwin/bin",
        "/opt/homebrew/bin",
        "/usr/local/bin",
    ]
    env["PATH"] = ":".join(extra_paths + [env.get("PATH", "")])
    env["CARGO_TARGET_DIR"] = cargo_target_dir
    return env


def run_nsh_test(test_file: str, cargo_target_dir: str, timeout_secs: int) -> Tuple[int, str, float]:
    t0 = time.monotonic()
    cmd = ["nsh", "test", "--offline", test_file]
    print(f"[TEST] running {' '.join(cmd)} (cwd={WORKBENCH_DIR})", flush=True)
    lines: List[str] = []
    proc = subprocess.Popen(
        cmd,
        cwd=str(WORKBENCH_DIR),
        env=build_nsh_env(cargo_target_dir),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        bufsize=1,
    )
    deadline = t0 + timeout_secs
    try:
        assert proc.stdout is not None
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                proc.kill()
                proc.wait(timeout=5)
                elapsed = time.monotonic() - t0
                print(f"[TEST] TIMED OUT after {elapsed:.1f}s", flush=True)
                return 124, "".join(lines), elapsed
            line = proc.stdout.readline()
            if not line:
                if proc.poll() is not None:
                    break
                continue
            lines.append(line)
            print(line.rstrip(), flush=True)
        rc = proc.wait(timeout=5)
    except Exception:
        proc.kill()
        proc.wait(timeout=5)
        raise
    elapsed = time.monotonic() - t0
    print(f"[TEST] exit={rc} elapsed={elapsed:.1f}s", flush=True)
    return rc, "".join(lines), elapsed


def parse_compare_metrics(output: str) -> List[Dict[str, object]]:
    rows: List[Dict[str, object]] = []
    pat = re.compile(
        r"\[COMPARE\]\s+(?P<title>.+?):\s+MAE=(?P<mae>[0-9.]+),\s+Match\(<=12\)=(?P<match>[0-9.]+)%\s*->\s*(?P<out>\S+)"
    )
    for line in output.splitlines():
        m = pat.search(line)
        if m:
            rows.append(
                {
                    "title": m.group("title").strip(),
                    "mae": float(m.group("mae")),
                    "match_pct": float(m.group("match")),
                    "compare_path": m.group("out"),
                }
            )
    motion_pat = re.compile(r"\[MOTION\]\s+Avg Match\(<=12px\)=(?P<avg>[0-9.]+)%\s*\|\s*(?P<detail>[^-]+)->\s*(?P<out>\S+)")
    for line in output.splitlines():
        m = motion_pat.search(line)
        if m:
            rows.append(
                {
                    "title": f"MOTION ({m.group('detail').strip()})",
                    "mae": None,
                    "match_pct": float(m.group("avg")),
                    "compare_path": m.group("out"),
                }
            )
    return rows


def run_compare_script(script_name: str) -> Tuple[int, List[Dict[str, object]]]:
    script_path = SCRIPT_DIR / script_name
    print(f"[COMPARE] running {script_path.name}")
    res = subprocess.run(
        [sys.executable, str(script_path)],
        cwd=str(NSH_ROOT.parent),
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        check=False,
    )
    print(res.stdout.rstrip())
    return res.returncode, parse_compare_metrics(res.stdout)


def run_pairs(pairs: Sequence[Tuple[str, str, str]]) -> List[Dict[str, object]]:
    if make_comparison is None:
        print("[ERROR] compare_parity.make_comparison unavailable (Pillow/NumPy missing)")
        return []
    out_dir = SCREENSHOTS_ROOT / "compare"
    out_dir.mkdir(parents=True, exist_ok=True)
    rows: List[Dict[str, object]] = []
    for fl_rel, ns_rel, title in pairs:
        fl_path = SCREENSHOTS_ROOT / "flutter_latest" / fl_rel
        ns_path = SCREENSHOTS_ROOT / "nsh_latest" / ns_rel
        if not fl_path.exists() or not ns_path.exists():
            print(f"[SKIP] {title} (flutter={fl_path.exists()}, nsh={ns_path.exists()})")
            continue
        out_path = out_dir / f"{Path(ns_rel).stem}_compare.png"
        mae, match_pct = make_comparison(str(fl_path), str(ns_path), str(out_path), title)
        rows.append(
            {
                "title": title,
                "mae": round(float(mae), 2),
                "match_pct": round(float(match_pct), 1),
                "compare_path": str(out_path),
            }
        )
    return rows


def parse_pair_arg(raw: str) -> Tuple[str, str, str]:
    parts = raw.split(":", 2)
    if len(parts) != 3:
        raise argparse.ArgumentTypeError("Expected flutter_rel:nsh_rel:Title")
    return parts[0], parts[1], parts[2]


def print_summary(rows: Sequence[Dict[str, object]], threshold: float) -> bool:
    if not rows:
        print("\n[SUMMARY] No comparison pairs evaluated.")
        return True
    print(f"\n| Case | MAE | Match(<=12px) | Gate (>={threshold:.1f}%) |")
    print("|---|---:|---:|---|")
    all_pass = True
    for r in rows:
        mae = "-" if r["mae"] is None else f"{r['mae']:.2f}"
        pct = float(r["match_pct"])
        ok = pct >= threshold
        if not ok:
            all_pass = False
        print(f"| {r['title']} | {mae} | {pct:.1f}% | {'PASS' if ok else 'FAIL'} |")
    return all_pass


def main() -> int:
    ap = argparse.ArgumentParser(description="General-purpose NSH UI recapture & 4-panel parity harness")
    ap.add_argument("--group", choices=sorted(PRESETS.keys()), help="Preset group key (A/B/C/D/F/G/RANKING/EXPRESSIVE)")
    ap.add_argument("--test", help="Custom workbench test file (e.g. SidebarShowcase.test.tsx)")
    ap.add_argument("--pair", action="append", type=parse_pair_arg, default=[], help="Custom compare pair flutter:nsh:Title")
    ap.add_argument("--force-unlock", action="store_true", help="Kill process(es) holding .nsh/rust/.describe.lock")
    ap.add_argument("--compare-only", action="store_true", help="Skip running nsh test and only run parity compare")
    ap.add_argument("--skip-compare", action="store_true", help="Only run nsh test without parity compare")
    ap.add_argument("--threshold", type=float, default=95.0, help="Match(<=12px) acceptance threshold (default 95.0)")
    ap.add_argument("--timeout", type=int, default=300, help="Timeout seconds for nsh test (default 300)")
    ap.add_argument("--cargo-target-dir", default=str(WORKBENCH_DIR / "target"), help="CARGO_TARGET_DIR (defaults to nsh/workbench/target)")
    ap.add_argument("--json-out", help="Optional path to write structured JSON results")
    args = ap.parse_args()

    if not args.group and not args.test and not args.pair:
        ap.error("Provide --group, --test, or --pair")

    preset = PRESETS.get(args.group) if args.group else None
    test_file = args.test or (preset.test_file if preset else "")

    report: Dict[str, object] = {
        "group": args.group,
        "test_file": test_file,
        "threshold": args.threshold,
        "test_exit": None,
        "test_elapsed_secs": None,
        "comparisons": [],
    }

    if not args.compare_only and test_file:
        if not release_lock(LOCK_FILE, force=args.force_unlock):
            return 2
        rc, _, elapsed = run_nsh_test(test_file, args.cargo_target_dir, args.timeout)
        report["test_exit"] = rc
        report["test_elapsed_secs"] = round(elapsed, 2)
        if rc != 0:
            if args.json_out:
                Path(args.json_out).write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
            return rc

    rows: List[Dict[str, object]] = []
    if not args.skip_compare:
        if preset and preset.compare_script:
            _, rows = run_compare_script(preset.compare_script)
        elif args.pair:
            rows = run_pairs(args.pair)
        elif preset and preset.pairs:
            rows = run_pairs(preset.pairs)

    report["comparisons"] = rows
    all_pass = print_summary(rows, args.threshold)
    report["all_pass"] = all_pass

    if args.json_out:
        out_p = Path(args.json_out)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
        print(f"[REPORT] wrote {out_p}")

    return 0 if all_pass else 1


if __name__ == "__main__":
    raise SystemExit(main())
