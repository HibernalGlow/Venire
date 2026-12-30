#!/usr/bin/env python3
"""Interactive collapsible phase runner for `task hmr:ptilo`.

- Runs build phases (Rust debug build, macOS Debug app build) with live ANSI
  phase headers and expandable/collapsible log drawers.
- Supports both mouse clicks (XTerm SGR mouse reporting) and keyboard
  navigation (Up/Down, Enter/Space, 1/2).
- Uses stdlib only (no pip/brew deps).
- Writes full raw logs to disk so nothing is ever lost.
- Auto-collapses completed phases; expands automatically on failure.
- Hands the real TTY straight over to `flutter run --debug --hot` for phase 3
  so r / R / q hot-reload and startup logs are 100% native.
"""

from __future__ import annotations

import os
import pty
import re
import select
import shutil
import signal
import subprocess
import sys
import termios
import time
import tty
from dataclasses import dataclass, field
from typing import Dict, List, Optional

ANSI_RE = re.compile(r"\x1b\[[0-9;?]*[a-zA-Z]|\x1b\][^\x07]*\x07")
MOUSE_SGR_RE = re.compile(rb"\x1b\[<(\d+);(\d+);(\d+)([Mm])")

BOLD = "\033[1m"
DIM = "\033[2m"
CYAN = "\033[36m"
GREEN = "\033[32m"
RED = "\033[31m"
YELLOW = "\033[33m"
RESET = "\033[0m"
CLEAR_SCREEN = "\033[H\033[J"
HIDE_CURSOR = "\033[?25l"
SHOW_CURSOR = "\033[?25h"
ENABLE_MOUSE = "\033[?1000h\033[?1006h"
DISABLE_MOUSE = "\033[?1000l\033[?1006l"


def strip_ansi(text: str) -> str:
    return ANSI_RE.sub("", text)


def clean_line(raw: str) -> str:
    raw = raw.rstrip("\r\n")
    if "\r" in raw:
        raw = raw.split("\r")[-1]
    return raw


@dataclass
class Phase:
    title: str
    cmd: List[str]
    log_path: str
    env: Optional[dict] = None
    cwd: Optional[str] = None
    status: str = "pending"  # pending | running | done | failed
    expanded: bool = False
    elapsed: float = 0.0
    lines: List[str] = field(default_factory=list)
    total_lines: int = 0
    return_code: int = 0


def render(phases: List[Phase], selected: int, hint: str, max_tail: int = 12) -> Dict[int, int]:
    cols = shutil.get_terminal_size((100, 30)).columns
    rows = shutil.get_terminal_size((100, 30)).lines
    expanded_count = sum(1 for p in phases if p.expanded)
    if expanded_count > 0:
        avail = max(4, rows - len(phases) - 4)
        per_phase = max(3, min(max_tail, avail // expanded_count))
    else:
        per_phase = 0

    out: List[str] = []
    row_to_phase: Dict[int, int] = {}
    out.append(f"{BOLD}{CYAN}Venire · Ptilo HMR{RESET}  {DIM}{hint}{RESET}")
    out.append("")
    cur_row = 3  # 1-indexed: row 1 = title, row 2 = blank line

    for idx, p in enumerate(phases):
        arrow = "▾" if p.expanded else "▸"
        marker = f"{CYAN}❯{RESET}" if idx == selected else " "
        if p.status == "pending":
            icon = f"{DIM}○{RESET}"
            meta = f"{DIM}pending{RESET}"
        elif p.status == "running":
            icon = f"{YELLOW}●{RESET}"
            meta = f"{YELLOW}{p.elapsed:.1f}s{RESET}  {DIM}{p.total_lines} lines{RESET}"
        elif p.status == "done":
            icon = f"{GREEN}✓{RESET}"
            meta = f"{GREEN}{p.elapsed:.1f}s{RESET}  {DIM}{p.total_lines} lines · {p.log_path}{RESET}"
        else:
            icon = f"{RED}✗{RESET}"
            meta = f"{RED}exit {p.return_code} ({p.elapsed:.1f}s){RESET}  {DIM}{p.log_path}{RESET}"

        title_style = BOLD if idx == selected or p.status == "running" else ""
        header = f"{marker} {arrow} {icon} {title_style}[{idx + 1}/{len(phases)}] {p.title}{RESET}  {meta}"
        out.append(header[: max(40, cols + 40)])
        row_to_phase[cur_row] = idx
        cur_row += 1

        if p.expanded and p.lines:
            shown = p.lines[-per_phase:] if per_phase > 0 else p.lines[-max_tail:]
            for ln in shown:
                safe = strip_ansi(ln)
                if len(safe) > cols - 8:
                    safe = safe[: max(10, cols - 9)] + "…"
                out.append(f"    {DIM}│{RESET} {safe}")
                cur_row += 1

    out.append("")
    sys.stdout.write(CLEAR_SCREEN + "\n".join(out) + "\n")
    sys.stdout.flush()
    return row_to_phase


def run_build_phases(phases: List[Phase]) -> bool:
    is_tty = sys.stdin.isatty() and sys.stdout.isatty()
    old_termios = None
    selected = 0
    row_to_phase: Dict[int, int] = {}
    hint = "点击阶段行 / Enter / Space / 1-2 折叠展开 · Ctrl-C 中止"

    if is_tty:
        old_termios = termios.tcgetattr(sys.stdin.fileno())
        tty.setcbreak(sys.stdin.fileno())
        sys.stdout.write(HIDE_CURSOR + ENABLE_MOUSE)
        sys.stdout.flush()

    try:
        for idx, phase in enumerate(phases):
            selected = idx
            phase.status = "running"
            phase.expanded = True
            start = time.monotonic()

            os.makedirs(os.path.dirname(phase.log_path) or ".", exist_ok=True)
            log_file = open(phase.log_path, "wb")

            master_fd, slave_fd = pty.openpty()
            env = os.environ.copy()
            if phase.env:
                env.update(phase.env)
            proc = subprocess.Popen(
                phase.cmd,
                cwd=phase.cwd,
                env=env,
                stdin=subprocess.DEVNULL,
                stdout=slave_fd,
                stderr=slave_fd,
                close_fds=True,
            )
            os.close(slave_fd)

            buf = b""
            last_draw = 0.0
            try:
                while True:
                    phase.elapsed = time.monotonic() - start
                    rlist = [master_fd]
                    if is_tty:
                        rlist.append(sys.stdin.fileno())
                    ready, _, _ = select.select(rlist, [], [], 0.1)

                    if is_tty and sys.stdin.fileno() in ready:
                        key = os.read(sys.stdin.fileno(), 64)
                        handled_mouse = False
                        for m in MOUSE_SGR_RE.finditer(key):
                            btn = int(m.group(1))
                            row = int(m.group(3))
                            kind = m.group(4)
                            if btn == 0 and kind == b"M" and row in row_to_phase:
                                p_idx = row_to_phase[row]
                                selected = p_idx
                                phases[p_idx].expanded = not phases[p_idx].expanded
                                last_draw = 0.0
                                handled_mouse = True
                        if handled_mouse:
                            pass
                        elif key in (b" ", b"\r", b"\n"):
                            phases[selected].expanded = not phases[selected].expanded
                            last_draw = 0.0
                        elif key in (b"1", b"2", b"3"):
                            t = int(key.decode()) - 1
                            if 0 <= t < len(phases):
                                selected = t
                                phases[t].expanded = not phases[t].expanded
                                last_draw = 0.0
                        elif key == b"\x1b[A":  # Up
                            selected = max(0, selected - 1)
                            last_draw = 0.0
                        elif key == b"\x1b[B":  # Down
                            selected = min(len(phases) - 1, selected + 1)
                            last_draw = 0.0
                        elif key == b"\x03":  # Ctrl-C
                            proc.send_signal(signal.SIGINT)
                            raise KeyboardInterrupt

                    if master_fd in ready:
                        try:
                            chunk = os.read(master_fd, 4096)
                        except OSError:
                            chunk = b""
                        if chunk:
                            log_file.write(chunk)
                            log_file.flush()
                            buf += chunk
                            while b"\n" in buf:
                                raw_line, buf = buf.split(b"\n", 1)
                                text = clean_line(raw_line.decode("utf-8", errors="replace"))
                                if text.strip():
                                    phase.lines.append(text)
                                    phase.total_lines += 1
                                    if len(phase.lines) > 200:
                                        phase.lines = phase.lines[-200:]
                        else:
                            if buf:
                                text = clean_line(buf.decode("utf-8", errors="replace"))
                                if text.strip():
                                    phase.lines.append(text)
                                    phase.total_lines += 1
                                buf = b""
                            break

                    now = time.monotonic()
                    if is_tty and now - last_draw >= 0.12:
                        row_to_phase = render(phases, selected, hint)
                        last_draw = now
            finally:
                os.close(master_fd)
                log_file.close()

            rc = proc.wait()
            phase.elapsed = time.monotonic() - start
            phase.return_code = rc
            if rc == 0:
                phase.status = "done"
                phase.expanded = False  # auto-collapse on success
            else:
                phase.status = "failed"
                phase.expanded = True  # auto-expand on failure
                if is_tty:
                    row_to_phase = render(phases, selected, f"失败 · 完整日志: {phase.log_path}", max_tail=18)
                else:
                    print(f"[FAIL] {phase.title} (exit {rc}) -> {phase.log_path}")
                    for ln in phase.lines[-25:]:
                        print("  " + strip_ansi(ln))
                return False

            if is_tty:
                row_to_phase = render(phases, selected, hint)
            else:
                print(f"[OK] {phase.title} ({phase.elapsed:.1f}s) -> {phase.log_path}")

        return True
    finally:
        if is_tty:
            sys.stdout.write(DISABLE_MOUSE + SHOW_CURSOR)
            sys.stdout.flush()
            if old_termios is not None:
                termios.tcsetattr(sys.stdin.fileno(), termios.TCSADRAIN, old_termios)


def main() -> int:
    if len(sys.argv) < 3:
        print("usage: hmr_progress.py <repo_root> <flutter_bin> [flutter_args...]", file=sys.stderr)
        return 2

    repo_root = sys.argv[1]
    flutter_cmd = sys.argv[2:]
    app_dir = os.path.join(repo_root, "vendor", "ptilo", "flutter")
    rust_manifest = os.path.join(repo_root, "vendor", "ptilo", "rust", "Cargo.toml")

    phases = [
        Phase(
            title="Rust debug (ptilo-uniffi)",
            cmd=["cargo", "build", "--manifest-path", rust_manifest, "--locked", "-p", "ptilo-uniffi"],
            log_path="/tmp/ptilo-embed-macos.log",
            env={
                "CARGO_TARGET_DIR": os.environ.get("CARGO_TARGET_DIR", os.path.join(repo_root, "nsh", "workbench", "target")),
                "RUSTC_WRAPPER": "",
            },
            cwd=repo_root,
        ),
        Phase(
            title="macOS Debug app (flutter build)",
            cmd=[*flutter_cmd, "build", "macos", "--debug", "--verbose"],
            log_path="/tmp/ptilo-macos-build.log",
            cwd=app_dir,
        ),
    ]

    ok = run_build_phases(phases)
    if not ok:
        return 1

    print(f"{BOLD}{GREEN}✓ 构建完成{RESET}  {DIM}Rust: {phases[0].elapsed:.1f}s · macOS: {phases[1].elapsed:.1f}s{RESET}")
    print(f"{BOLD}{CYAN}▸ [3/3] 启动并挂载 HMR{RESET}  {DIM}(r 热重载 · R 热重启 · q 退出){RESET}\n")
    os.chdir(app_dir)
    run_cmd = [*flutter_cmd, "run", "--debug", "--hot", "-d", "macos", "--no-pub"]
    os.execvp(run_cmd[0], run_cmd)


if __name__ == "__main__":
    raise SystemExit(main())
