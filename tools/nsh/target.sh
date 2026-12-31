#!/usr/bin/env bash
# Task sources this file without arguments in each NSH command. Override inherited
# CARGO_TARGET_DIR here, since Task's env block can lose to a parent process.
root=$(git rev-parse --show-toplevel) || exit 1
git_dir=$(git rev-parse --git-common-dir) || exit 1
mode_file="$git_dir/venire-rust-target-mode"
local_target="$root/nsh/workbench/target"
box=/Volumes/BOX
box_target="$box/rossi-target"

box_ready() {
  [ -d "$box" ] && [ -w "$box" ] &&
    { [ ! -e "$box_target" ] || { [ -d "$box_target" ] && [ -w "$box_target" ]; }; }
}

action=${1:-env}
case "$action" in
  local|box|auto)
    printf '%s\n' "$action" > "$mode_file" || exit 1
    mode=$action
    action=status
    ;;
  *)
    mode=${VENIRE_TARGET_MODE:-}
    if [ -z "$mode" ] && [ -f "$mode_file" ]; then
      mode=$(tr -d '[:space:]' < "$mode_file")
    fi
    ;;
esac

# Preserve the existing automatic selection for non-NSH Rust tasks only.
if [ "$action" = rust ]; then
  case "$mode" in
    local|internal) echo "$local_target" ;;
    *) if box_ready; then echo "$box_target"; else echo "$local_target"; fi ;;
  esac
  exit 0
fi

case "$mode" in
  box) CARGO_TARGET_DIR=$box_target ;;
  local|internal|auto|'') mode=local; CARGO_TARGET_DIR=$local_target ;;
  *) echo "未知 NSH 缓存模式 ${mode}，请使用 local 或 box" >&2; exit 1 ;;
esac
if [ "$action" = status ]; then
  echo "NSH 固定模式: $mode"
  echo "NSH CARGO_TARGET_DIR: $CARGO_TARGET_DIR"
  echo "手动切换: task target:local | task target:box"
fi
if [ "$mode" = box ] && ! box_ready; then
  echo "BOX 未挂载或缓存目录不可写。请接入 BOX 或运行 task target:local。NSH 不会自动切盘。" >&2
  [ "$action" = status ] && exit 0
  exit 1
fi
[ "$action" != status ] || exit 0

# Keep nested task invocations on the same disk even if the saved mode changes.
export VENIRE_TARGET_MODE="$mode" CARGO_TARGET_DIR
if [ "$mode" = box ]; then
  # The native loaders otherwise only probe the workbench and app bundle.
  export VENIRE_BREEZE_FFI_LIB="${VENIRE_BREEZE_FFI_LIB:-$CARGO_TARGET_DIR/debug/libvenire_breeze_ffi.dylib}"
  export VENIRE_SKWIR_DYLIB="${VENIRE_SKWIR_DYLIB:-$CARGO_TARGET_DIR/debug/libvenire_skwir_view.dylib}"
  export VENIRE_QUILL_DYLIB="${VENIRE_QUILL_DYLIB:-$CARGO_TARGET_DIR/debug/libvenire_quill_view.dylib}"
fi
