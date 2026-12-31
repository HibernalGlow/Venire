#!/usr/bin/env bash
# Shared interactive launcher TUI for `task nsh` (dev) and `task nsh:release`.
#
# Usage: eval "$(NSH_TARGET= bash tools/nsh/launch_tui.sh [dev|release])"
# Honors NSH_TARGET / NSH_VERBOSE / CARGO_QUIET and prints shell assignments
# (`NSH_TARGET=...`, `NSH_VERBOSE=0|1`, `CARGO_QUIET=0|1`) on stdout. All human
# messages go to stderr so the stdout remains safe to eval.
set -u

mode="${1:-dev}"
target="${NSH_TARGET:-}"
verbose="${NSH_VERBOSE:-}"
quiet="${CARGO_QUIET:-}"

nsh_pick() {
  fzf "$@" || {
    status_code=$?
    case "$status_code" in
      1|130) return 0 ;;
      *) return "$status_code" ;;
    esac
  }
}

if [ -z "$target" ]; then
  # stdout 被调用方用 `$(...)` 捕获，因此判断交互性看 stdin 与 stderr（fzf 直接操作 /dev/tty）。
  if [ ! -t 0 ] || [ ! -t 2 ]; then
    echo "非交互终端且未指定 NSH_TARGET，默认启动 native（可选：native|gpui-slim|gpui-minimal|gpui-skwir|gpui|web|tui）" >&2
    target="native"
  elif command -v fzf >/dev/null 2>&1; then
    choice="$(printf '%s\n' \
      'native        — macOS 原生 AppKit (nsh dev)' \
      'gpui-slim     — 裁剪版 GPUI (with-app-all，NSH_QUILL=1 启用 Quill)' \
      'gpui-minimal  — 最轻 GPUI 宿主 (带 stub 可直接跑 App.tsx，无 reader/state/skwir_core)' \
      'gpui-skwir    — 启动 Skwir + Rossi/Breeze + 小说（NSH_QUILL=1 启用 Quill）' \
      'build-skwir   — 只编译 Skwir GPUI 宿主，不编 Quill，不启动' \
      'gpui          — 官方 nsh-gpui-host (nsh run --target gpui)' \
      'web           — 浏览器 (nsh run --target web)' \
      'tui           — 终端 TUI (nsh run --target tui)' \
      | nsh_pick --height=13 --layout=reverse --border \
          --prompt="NSH ${mode} 模式 > " \
          --header='↑↓ 选择 · Enter 下一步 · Esc 取消')"
    [ -z "$choice" ] && { echo "已取消" >&2; exit 0; }
    target="${choice%% *}"
    if [ -z "$verbose" ] && [ -z "$quiet" ]; then
      log_choice="$(printf '%s\n' \
        'normal   — 默认（简洁进度）' \
        'verbose  — 详细（打印每个 crate 编译日志，无刷屏进度条）' \
        'quiet    — 静默（仅显示警告与报错）' \
        | nsh_pick --height=8 --layout=reverse --border \
            --prompt="Rust 编译输出 (${mode}) > " \
            --header='↑↓ 选择 · Enter 确认 · Esc 取消')"
      [ -z "$log_choice" ] && { echo "已取消" >&2; exit 0; }
      case "${log_choice%% *}" in
        verbose) verbose=1; quiet=0 ;;
        quiet) verbose=0; quiet=1 ;;
        *) verbose=0; quiet=0 ;;
      esac
    fi
  else
    echo "请选择 Venire NSH 启动模式（${mode}）：" >&2
    echo "  1) native        — macOS 原生 AppKit (nsh dev)" >&2
    echo "  2) gpui-slim     — 裁剪版 GPUI (with-app-all，NSH_QUILL=1 启用 Quill)" >&2
    echo "  3) gpui-minimal  — 最轻 GPUI 宿主 (带 stub 可直接跑 App.tsx，无 reader/state/skwir_core)" >&2
    echo "  4) gpui-skwir    — GPUI Fast + Skwir + Rossi/Breeze + 小说（NSH_QUILL=1 启用 Quill）" >&2
    echo "  5) gpui          — 官方 nsh-gpui-host (nsh run --target gpui)" >&2
    echo "  6) web           — 浏览器 (nsh run --target web)" >&2
    echo "  7) tui           — 终端 TUI (nsh run --target tui)" >&2
    echo "  8) build-skwir   — 只编译 Skwir GPUI 宿主，不编 Quill，不启动" >&2
    printf "输入编号 [1-8，默认 1]: " >&2
    read -r idx
    case "${idx:-1}" in
      1|native) target="native" ;;
      2|gpui-slim) target="gpui-slim" ;;
      3|gpui-minimal) target="gpui-minimal" ;;
      4|gpui-skwir) target="gpui-skwir" ;;
      5|gpui) target="gpui" ;;
      6|web) target="web" ;;
      7|tui) target="tui" ;;
      8|build-skwir) target="build-skwir" ;;
      q|Q) echo "已取消" >&2; exit 0 ;;
      *) echo "无效选择: $idx" >&2; exit 1 ;;
    esac
    if [ -z "$verbose" ] && [ -z "$quiet" ]; then
      echo "Rust 编译输出：1) 默认进度  2) 详细日志  3) 静默" >&2
      printf "输入编号 [1-3，默认 1]: " >&2
      read -r lidx
      case "${lidx:-1}" in
        2|verbose) verbose=1; quiet=0 ;;
        3|quiet) verbose=0; quiet=1 ;;
        *) verbose=0; quiet=0 ;;
      esac
    fi
  fi
fi

case "$target" in
  native|gpui-slim|gpui-minimal|gpui-skwir|build-skwir|gpui|web|tui) ;;
  *) echo "未知 NSH_TARGET: ${target}（可选：native|gpui-slim|gpui-minimal|gpui-skwir|build-skwir|gpui|web|tui）" >&2; exit 1 ;;
esac

verbose="${verbose:-0}"
quiet="${quiet:-0}"
case "$verbose" in 0|1) ;; *) verbose=0 ;; esac
case "$quiet" in 0|1) ;; *) quiet=0 ;; esac

printf 'NSH_TARGET=%s\n' "$target"
printf 'NSH_VERBOSE=%s\n' "$verbose"
printf 'CARGO_QUIET=%s\n' "$quiet"
