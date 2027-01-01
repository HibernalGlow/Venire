#!/usr/bin/env bash
# Task sources this file without arguments in each NSH command. Override inherited
# Cargo paths here, since Task's env block can lose to a parent process.
root=$(git rev-parse --show-toplevel) || exit 1
git_dir=$(git rev-parse --git-common-dir) || exit 1
mode_file="$git_dir/venire-rust-target-mode"
local_target="$root/nsh/workbench/target"
box=/Volumes/BOX
box_image="$box/VenireBuild.sparsebundle"
box_volume=/Volumes/VenireBuild
box_target="$box_volume/rossi-target"

target_writable() {
  [ -d "$1" ] && [ -w "$1" ] &&
    { [ ! -e "$1/rossi-target" ] || { [ -d "$1/rossi-target" ] && [ -w "$1/rossi-target" ]; }; }
}

box_ready() {
  python3 "$root/tools/nsh/box_image.py" "$box_image" "$box_volume" "$git_dir" &&
    [ ! -L "$box_target" ] && target_writable "$box_volume"
}

read_mode() {
  mode=${1:-}
  if [ -z "$mode" ] && [ -f "$mode_file" ]; then
    mode=$(tr -d '[:space:]' < "$mode_file")
  fi
}

action=${1:-env}
switched=0
case "$action" in
  local|box|auto)
    printf '%s\n' "$action" > "$mode_file" || exit 1
    mode=$action
    switched=1
    action=status
    ;;
  *)
    mode=
    ;;
esac

# Preserve the existing automatic selection for non-NSH Rust tasks only.
if [ "$action" = rust ]; then
  read_mode "${VENIRE_TARGET_MODE:-}"
  case "$mode" in
    local|internal) echo "$local_target" ;;
    box) if box_ready; then echo "$box_target"; else echo "$local_target"; fi ;;
    *) if target_writable "$box"; then echo "$box/rossi-target"; else echo "$local_target"; fi ;;
  esac
  exit 0
fi

NSH_PROFILE=${NSH_PROFILE:-debug}
case "$NSH_PROFILE" in
  debug) profile_dir=debug ;;
  release) profile_dir=release ;;
  *) echo "未知 NSH_PROFILE ${NSH_PROFILE}，请使用 debug 或 release" >&2; exit 1 ;;
esac

explicit_dir=${NSH_TARGET_DIR:-}
if [ "$switched" = 0 ] && [ -n "$explicit_dir" ]; then
  case "$explicit_dir" in
    /*) ;;
    *) echo "NSH_TARGET_DIR 必须是绝对路径: ${explicit_dir}" >&2; exit 1 ;;
  esac
  mode=explicit
  CARGO_TARGET_DIR=$explicit_dir
else
  [ "$switched" = 1 ] || read_mode "${NSH_TARGET_MODE:-${VENIRE_TARGET_MODE:-}}"
  case "$mode" in
    box) CARGO_TARGET_DIR=$box_target ;;
    local|internal|auto|'') mode=local; CARGO_TARGET_DIR=$local_target ;;
    *) echo "未知 NSH 缓存模式 ${mode}，请使用 local 或 box" >&2; exit 1 ;;
  esac
fi
# Keep intermediates and incremental state on the same APFS volume as outputs.
CARGO_BUILD_BUILD_DIR=$CARGO_TARGET_DIR
if [ "$action" = status ]; then
  echo "NSH 固定模式: $mode"
  if [ "$mode" = box ]; then echo "BOX APFS 映像: $box_image"; fi
  echo "NSH_PROFILE: $NSH_PROFILE"
  echo "NSH CARGO_TARGET_DIR: $CARGO_TARGET_DIR"
  echo "NSH CARGO_BUILD_BUILD_DIR: $CARGO_BUILD_BUILD_DIR"
  echo "手动切换: task target:local | task target:box"
fi
if [ "$mode" = box ] && ! box_ready; then
  echo "BOX 未挂载或缓存目录不可写。请接入 BOX 或运行 task target:local。NSH 不会自动切盘。" >&2
  [ "$action" = status ] && exit 0
  exit 1
fi
[ "$action" != status ] || exit 0

# Keep nested task invocations on the same disk even if the saved mode changes.
export VENIRE_TARGET_MODE="$mode" CARGO_TARGET_DIR CARGO_BUILD_BUILD_DIR \
  NSH_CARGO_PROFILE_DIR="$profile_dir"
if [ "$mode" = explicit ]; then
  export NSH_TARGET_DIR="$explicit_dir"
fi
# Keep native dylib lookup aligned with the active profile and target directory.
# Loaders skip missing paths, so exporting these is safe for every NSH mode.
export VENIRE_BREEZE_FFI_LIB="${VENIRE_BREEZE_FFI_LIB:-$CARGO_TARGET_DIR/$profile_dir/libvenire_breeze_ffi.dylib}"
export VENIRE_SKWIR_DYLIB="${VENIRE_SKWIR_DYLIB:-$CARGO_TARGET_DIR/$profile_dir/libvenire_skwir_view.dylib}"
export VENIRE_QUILL_DYLIB="${VENIRE_QUILL_DYLIB:-$CARGO_TARGET_DIR/$profile_dir/libvenire_quill_view.dylib}"
