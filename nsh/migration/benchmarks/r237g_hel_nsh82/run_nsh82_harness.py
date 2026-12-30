#!/usr/bin/env python3
"""Isolated NSH-82 benchmark harness checker & runner wrapper.

Does not touch shared hotspots, system settings, or /Volumes/BOX/1Hub.
Enforces CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO_ROOT = HERE.parents[3]
UNIFIED_TARGET_DIR = REPO_ROOT / "nsh" / "workbench" / "target"
ROS_REF_DIR = REPO_ROOT / "vendor" / "rossi" / "vendor" / "rosier"
PARITY_TOOLS = REPO_ROOT / "tools" / "perf" / "rosier_parity"
DATASET_A = Path("/Volumes/BOX/1Hub/EH/艾西-刻晴.zip")
DATASET_A_SHA256 = "7e562d812102ed8d61bd645e905eaeda7dfd164b9c90ae90b891f6f50296f64f"
ROSIER_APP = Path("/Applications/Rosier.app")
LIBMPV = Path("/opt/homebrew/lib/libmpv.2.dylib")
NSH_BIN = REPO_ROOT / "build" / "nsh" / "nsh-latest" / "bin" / "nsh"
EXISTING_REF_BIN = REPO_ROOT / "build" / "perf" / "rosier-ref" / "release" / "rosier"


def run_cmd(cmd: list[str], cwd: Path, env: dict[str, str] | None = None) -> tuple[int, str, str]:
    proc = subprocess.run(cmd, cwd=cwd, env=env, text=True, capture_output=True)
    return proc.returncode, proc.stdout.strip(), proc.stderr.strip()


def safe_exists(path: Path) -> bool | str:
    try:
        return path.exists()
    except PermissionError:
        return "BLOCKED_EPERM"


def check_dataset_a() -> dict[str, object]:
    try:
        st = DATASET_A.stat()
    except PermissionError as exc:
        return {"path": str(DATASET_A), "status": "BLOCKED_EPERM", "error": str(exc)}
    except FileNotFoundError as exc:
        return {"path": str(DATASET_A), "status": "NOT_FOUND", "error": str(exc)}

    h = hashlib.sha256()
    with DATASET_A.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    digest = h.hexdigest()
    return {
        "path": str(DATASET_A),
        "status": "OK" if digest == DATASET_A_SHA256 else "SHA256_MISMATCH",
        "size_bytes": st.st_size,
        "sha256": digest,
        "expected_sha256": DATASET_A_SHA256,
    }


def check_machine_readiness() -> dict[str, object]:
    rc_pwr, out_pwr, err_pwr = run_cmd(["pmset", "-g", "batt"], REPO_ROOT)
    rc_lpm, out_lpm, err_lpm = run_cmd(["pmset", "-g"], REPO_ROOT)
    on_ac = "AC Power" in out_pwr if rc_pwr == 0 else None
    low_power = None
    if rc_lpm == 0:
        for line in out_lpm.splitlines():
            if "lowpowermode" in line.lower():
                low_power = line.strip().endswith("1")
                break
    return {
        "ac_power": on_ac,
        "low_power_mode": low_power,
        "pmset_batt_rc": rc_pwr,
        "pmset_batt_err": err_pwr or None,
        "pmset_g_rc": rc_lpm,
        "pmset_g_err": err_lpm or None,
    }


def validate_schema_contract() -> dict[str, object]:
    sys.path.insert(0, str(PARITY_TOOLS))
    from latency import OPERATIONS, checked_trace, compare_latency  # type: ignore

    ev_startup = json.dumps({"seq": 0, "input": "startup", "t": 0.0, "ms": 12.5})
    st_startup = json.dumps(
        {"seq": 0, "input": "startup", "endpoint": "present", "presentMs": 12.5}
    )
    checked = checked_trace([ev_startup], ["startup"], [st_startup])
    ref = {op: [10.0] * 20 for op in OPERATIONS}
    cand = {op: [10.0] * 20 for op in OPERATIONS}
    cmp_res = compare_latency(ref, ref, ref, cand, rounds=20)
    all_passed = all(v["passed"] for v in cmp_res.values())
    return {
        "operations_count": len(OPERATIONS),
        "operations": list(OPERATIONS),
        "startup_trace_checked": len(checked) == 1,
        "synthetic_aa_all_passed": all_passed,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--out",
        default=str(HERE / "latest_check.json"),
        help="Path to write JSON verification report",
    )
    args = parser.parse_args()

    env = dict(os.environ)
    env["CARGO_TARGET_DIR"] = str(UNIFIED_TARGET_DIR)

    rc_git, out_git, err_git = run_cmd(
        ["git", "-C", str(ROS_REF_DIR), "status", "--short"], REPO_ROOT
    )
    rc_rev, out_rev, _ = run_cmd(
        ["git", "-C", str(ROS_REF_DIR), "rev-parse", "HEAD"], REPO_ROOT
    )
    rc_ut, out_ut, err_ut = run_cmd(
        ["python3", "-B", "-m", "unittest", "discover", "-s", str(PARITY_TOOLS), "-v"],
        REPO_ROOT,
        env=env,
    )

    report = {
        "task_id": "NSH-82",
        "marker": "V29-R237G-HEL-NSH-82",
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "cargo_target_dir": str(UNIFIED_TARGET_DIR),
        "rosier_ref": {
            "path": str(ROS_REF_DIR),
            "head": out_rev,
            "status_rc": rc_git,
            "clean": (rc_git == 0 and out_git == ""),
            "status_output": out_git,
            "status_error": err_git or None,
        },
        "artifacts": {
            "nsh_bin_exists": safe_exists(NSH_BIN),
            "existing_rosier_ref_bin_exists": safe_exists(EXISTING_REF_BIN),
            "rosier_app_exists": safe_exists(ROSIER_APP),
            "libmpv_exists": safe_exists(LIBMPV),
            "unified_target_dir_exists": safe_exists(UNIFIED_TARGET_DIR),
        },
        "dataset_a": check_dataset_a(),
        "machine_readiness": check_machine_readiness(),
        "unit_tests": {
            "exit_code": rc_ut,
            "passed": rc_ut == 0,
            "summary": (err_ut.splitlines()[-1] if err_ut else out_ut.splitlines()[-1] if out_ut else ""),
        },
        "schema_contract": validate_schema_contract(),
        "verdict": "BLOCKED_PENDING_LIVE_BENCH_AND_ZERON_IPC",
    }

    out_path = Path(args.out)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0 if (rc_ut == 0 and report["rosier_ref"]["clean"]) else 1


if __name__ == "__main__":
    raise SystemExit(main())
