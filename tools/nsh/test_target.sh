#!/usr/bin/env bash
# Exercise actual Task nesting against a temporary Git repo and logging stubs.
# Never run Cargo, NSH, or a graphical host, or write to the real BOX volume.
set -eu
repo=$(cd "$(dirname "$0")/../.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd -P "$tmp"
tmp=$PWD
unset VENIRE_TARGET_MODE NSH_SKIP_BREEZE NSH_REBUILD NSH_BUILD_VIEWS VENIRE_BREEZE_FFI_LIB
unset NSH_QUILL NSH_HOST_FEATURES NSH_BUILD_ONLY REQUEST_RELOAD NSH_PORT
unset NSH_PROFILE NSH_TARGET_MODE NSH_TARGET_DIR NSH_CARGO_PROFILE_DIR
unset GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
git init -q
mkdir -p bin tools/{nsh,quill} nsh/workbench/{hosts/venire-skwir-gpui-host,hosts/venire-gpui-host/src,ext} BOX
cp "$repo/tools/quill/dev.toml" tools/quill/
export PATH="$tmp/bin:$PATH" TRACE="$tmp/trace" CARGO_TARGET_DIR="$tmp/ignored"
local_dir="$tmp/nsh/workbench/target"
box_dir="$tmp/VenireBuild/rossi-target"
export CARGO_BUILD_BUILD_DIR="$tmp/ignored"
sed "s|/opt/homebrew/opt/rustup/bin|$tmp/bin|g" "$repo/Taskfile.yml" > Taskfile.yml
sed "s|/opt/homebrew/opt/rustup/bin|$tmp/bin|g" "$repo/tools/nsh/dev_gpui.sh" > tools/nsh/dev_gpui.sh
sed "s|=/Volumes/|=$tmp/|g" "$repo/tools/nsh/target.sh" > tools/nsh/target.sh
cp "$repo/tools/nsh/"{launch_tui,dev_session}.sh tools/nsh/
mkdir BOX/VenireBuild.sparsebundle
cat > tools/nsh/box_image.py <<'STUB'
import sys
from pathlib import Path
image, volume, git_dir = map(Path, sys.argv[1:])
if not image.is_dir() or image.name != "VenireBuild.sparsebundle":
    sys.exit(1)
volume.mkdir(exist_ok=True)
STUB
cat > bin/cargo <<'STUB'
#!/usr/bin/env bash
set -eu
[ "$CARGO_BUILD_BUILD_DIR" = "$CARGO_TARGET_DIR" ] || exit 1
echo "cargo $CARGO_TARGET_DIR $*" >> "$TRACE"
profile=debug
for arg in "$@"; do
  if [ "$arg" = "--release" ]; then profile=release; fi
done
case "$*" in
  *hosts/*)
    host=$(basename "$(dirname "$3")")
    mkdir -p "$CARGO_TARGET_DIR/$profile"
    cp "$PWD/../../bin/nsh" "$CARGO_TARGET_DIR/$profile/$host"
    ;;
esac
STUB
cat > bin/nsh <<'STUB'
#!/usr/bin/env bash
[ "${CARGO_BUILD_BUILD_DIR:-}" = "$CARGO_TARGET_DIR" ] || exit 1
echo "$(basename "$0") $CARGO_TARGET_DIR ${VENIRE_BREEZE_FFI_LIB:-} $*" >> "$TRACE"
if [[ "$*" != *--server-only* && -n "${REQUEST_RELOAD:-}" ]]; then
  [ -d "${VENIRE_NSH_RELOAD_DIR:-}" ] || exit 2
  [ ! -e "$VENIRE_NSH_RELOAD_DIR/reload" ] || exit 3
  if [ ! -e "$TRACE.session" ]; then
    echo "$VENIRE_NSH_RELOAD_DIR" > "$TRACE.session"
    touch "$VENIRE_NSH_RELOAD_DIR/reload"
    exit "$REQUEST_RELOAD"
  fi
fi
STUB
chmod +x bin/cargo bin/nsh
expect() { grep -Fq -- "$1" "$TRACE" || { cat "$TRACE"; exit 1; }; }
expect_build_only() {
  expect "$1"
  if grep -v '^cargo ' "$TRACE"; then exit 1; fi
}

# Neither a legacy auto mode nor a mounted disk changes NSH's default.
task target:auto
task build:breeze:nsh
expect "cargo $local_dir build"
task target:box
task target > status.log
grep -Fq "NSH CARGO_TARGET_DIR: $box_dir" status.log
grep -Fq "NSH CARGO_BUILD_BUILD_DIR: $box_dir" status.log
grep -Fq "其他 Rust 任务: $box_dir" status.log
: > "$TRACE"
task nsh NSH_TARGET=gpui-skwir
expect "cargo $box_dir build --manifest-path $tmp/nsh/workbench/ext/venire-breeze-ffi"
expect "cargo $box_dir build --manifest-path hosts/venire-skwir-gpui-host"
expect "venire-skwir-gpui-host-full $box_dir $box_dir/debug/libvenire_breeze_ffi.dylib"
: > "$TRACE"
task nsh NSH_TARGET=gpui-skwir
expect "venire-skwir-gpui-host-full $box_dir"
if grep -q 'build --manifest-path hosts/' "$TRACE"; then exit 1; fi
task nsh NSH_TARGET=gpui-minimal
expect "venire-gpui-host-minimal $box_dir"
task nsh NSH_TARGET=native
expect "nsh $box_dir $box_dir/debug/libvenire_breeze_ffi.dylib dev App.tsx"

mv BOX disconnected
: > "$TRACE"
if task build:breeze:nsh > error.log 2>&1; then exit 1; fi
grep -q 'task target:local' error.log
[ ! -s "$TRACE" ] && [ ! -e BOX ] || exit 1
mv disconnected BOX
mv BOX/VenireBuild.sparsebundle BOX/original
if task build:breeze:nsh > error.log 2>&1; then exit 1; fi
[ ! -s "$TRACE" ] && [ ! -e BOX/rossi-target ] || exit 1
mv BOX/original BOX/VenireBuild.sparsebundle
task build:breeze:nsh
expect "cargo $box_dir build"
task target:local
: > "$TRACE"
task nsh NSH_TARGET=gpui-slim
expect "venire-gpui-host-slim $local_dir"
expect "--features with-app-all"
if grep -q 'with-quill' "$TRACE"; then exit 1; fi

# Exercise both Task CLI and inherited environment, including a round trip
# through the profile cache. The executables in this fixture only log argv.
: > "$TRACE"
NSH_QUILL=0 task nsh NSH_TARGET=gpui-slim NSH_QUILL=1
expect "--features with-app-all,with-quill"
expect "venire-gpui-host-slim-quill $local_dir"
: > "$TRACE"
NSH_QUILL=1 task nsh NSH_TARGET=gpui-slim NSH_QUILL=0
expect "venire-gpui-host-slim $local_dir"
if grep -q 'build --manifest-path hosts/' "$TRACE"; then exit 1; fi
NSH_QUILL=1 task nsh NSH_TARGET=gpui-skwir
expect "--features with-full,with-quill"
expect "venire-skwir-gpui-host-full-quill $local_dir"
# Reuse an unchanged Quill profile. Invalidate just the opted-in cache
# when its Cargo settings or the shared component change.
: > "$TRACE"
NSH_QUILL=1 task nsh NSH_TARGET=gpui-skwir
if grep -q 'build --manifest-path hosts/' "$TRACE"; then exit 1; fi
touch -t 200101010000 "$local_dir/profiles/venire-skwir-gpui-host-full-quill"
touch -t 200201010000 tools/quill/dev.toml
: > "$TRACE"
NSH_QUILL=1 task nsh NSH_TARGET=gpui-skwir
expect "--config $tmp/tools/quill/dev.toml"
touch -t 200301010000 "$local_dir/profiles/venire-skwir-gpui-host-full-quill"
touch -t 200401010000 nsh/workbench/hosts/venire-gpui-host/src/quill_component.rs
: > "$TRACE"
NSH_QUILL=1 task nsh NSH_TARGET=gpui-skwir
expect "--features with-full,with-quill"
: > "$TRACE"
task nsh NSH_TARGET=gpui-skwir
expect "--features with-full"
task nsh NSH_TARGET=gpui-minimal NSH_QUILL=1
expect "venire-gpui-host-minimal $local_dir"
if grep -q 'with-quill' "$TRACE"; then exit 1; fi

# Explicit builds must reach Cargo even with warm profiles and never run
# the server or host. The dedicated menu choice always excludes Quill.
: > "$TRACE"
task build:nsh
expect_build_only 'hosts/venire-skwir-gpui-host/Cargo.toml --features with-full'
NSH_QUILL=1 task nsh NSH_TARGET=build-skwir
if grep -q 'quill' "$TRACE"; then exit 1; fi
expect_build_only 'venire-skwir-gpui-host'
[ -x "$local_dir/profiles/venire-skwir-gpui-host-full" ]
: > "$TRACE"
task nsh NSH_TARGET=gpui-skwir NSH_QUILL=1 -- --build-only
expect_build_only '--features with-full,with-quill'
expect "--config $tmp/tools/quill/dev.toml"
: > "$TRACE"
task nsh NSH_TARGET=gpui-slim NSH_BUILD_ONLY=1
expect_build_only '--features with-app-all'
: > "$TRACE"
if task build:nsh NSH_TARGET=web > error.log 2>&1; then exit 1; fi
[ ! -s "$TRACE" ]

mkdir -p tools/skwir
echo 'print("stub-skwir")' > tools/skwir/prepare.py
export QUILL_DIR="$tmp/stub-quill"
: > "$TRACE"
task build:nsh NSH_TARGET=native
expect_build_only '-p skwir-macos-view'
: > "$TRACE"
task nsh NSH_TARGET=native NSH_BUILD_VIEWS=1
expect "-p skwir-macos-view"
NSH_QUILL=1 task build:native:nsh NSH_QUILL=0
if grep -q 'quill-macos-view' "$TRACE"; then exit 1; fi
mkdir "$QUILL_DIR"
touch "$QUILL_DIR/Cargo.toml"
task build:native:nsh NSH_QUILL=1
expect "-p quill-macos-view"
: > "$TRACE"
task nsh NSH_TARGET=native NSH_QUILL=1
expect "-p quill-macos-view"
: > "$TRACE"
task build:quill:nsh
expect "-p quill-macos-view"
expect "--config $tmp/tools/quill/dev.toml"
# Release profile is selected per invocation, with a separate host cache per
# Cargo profile and matching dylib lookup directories.
: > "$TRACE"
NSH_PROFILE=release NSH_TARGET_MODE=box task nsh NSH_TARGET=gpui-skwir
expect "cargo $box_dir build --manifest-path $tmp/nsh/workbench/ext/venire-breeze-ffi/Cargo.toml --lib --release"
expect "cargo $box_dir build --manifest-path hosts/venire-skwir-gpui-host/Cargo.toml --features with-full --release"
expect "venire-skwir-gpui-host-full $box_dir $box_dir/release/libvenire_breeze_ffi.dylib"
[ -x "$box_dir/profiles/release/venire-skwir-gpui-host-full" ]
task target > status.log
grep -Fq "NSH CARGO_TARGET_DIR: $local_dir" status.log
grep -Fq "其他 Rust 任务: $local_dir" status.log
# The temporary disk override does not save the selection; the release host
# is reused without rebuilding the host crate.
: > "$TRACE"
NSH_PROFILE=release NSH_TARGET_MODE=box task nsh NSH_TARGET=gpui-skwir
if grep -q 'build --manifest-path hosts/' "$TRACE"; then exit 1; fi
expect "venire-skwir-gpui-host-full $box_dir $box_dir/release/libvenire_breeze_ffi.dylib"
# An explicit absolute target directory works without touching BOX.
custom_dir="$tmp/custom-target"
: > "$TRACE"
NSH_TARGET_DIR="$custom_dir" NSH_PROFILE=release task build:nsh NSH_TARGET=gpui-slim
expect_build_only "cargo $custom_dir build --manifest-path hosts/venire-gpui-host/Cargo.toml --features with-app-all --release"
[ -x "$custom_dir/profiles/release/venire-gpui-host-slim" ]
# Release reaches nsh run/dev and the AppKit helper dylibs as well.
: > "$TRACE"
NSH_PROFILE=release task nsh NSH_TARGET=native NSH_BUILD_VIEWS=1
expect "-p skwir-macos-view -p skwir-archive-worker --release"
expect "nsh $local_dir $local_dir/release/libvenire_breeze_ffi.dylib dev --release App.tsx"
: > "$TRACE"
NSH_PROFILE=release task nsh NSH_TARGET=gpui
expect "nsh $local_dir $local_dir/release/libvenire_breeze_ffi.dylib run --release --target gpui App.tsx"
# Invalid profile and relative target directories stop before any build.
: > "$TRACE"
if NSH_PROFILE=fast task build:nsh NSH_TARGET=gpui-slim > error.log 2>&1; then exit 1; fi
grep -q 'NSH_PROFILE' error.log
[ ! -s "$TRACE" ]
if NSH_TARGET_DIR=relative task build:nsh NSH_TARGET=gpui-slim > error.log 2>&1; then exit 1; fi
grep -q 'NSH_TARGET_DIR' error.log
[ ! -s "$TRACE" ]
# Android NSH packaging reuses target.sh for BOX and explicit target directories.
mkdir -p nsh/workbench/scripts
cat > nsh/workbench/scripts/package_android_nsh.sh <<'STUB'
#!/usr/bin/env bash
set -eu
[ "$CARGO_BUILD_BUILD_DIR" = "$CARGO_TARGET_DIR" ] || exit 1
echo "android $CARGO_TARGET_DIR $VENIRE_TARGET_MODE" >> "$TRACE"
STUB
chmod +x nsh/workbench/scripts/package_android_nsh.sh
: > "$TRACE"
task build:nsh:apk NSH_TARGET_MODE=box
expect "android $box_dir box"
: > "$TRACE"
task build:nsh:apk NSH_TARGET_DIR="$custom_dir"
expect "android $custom_dir explicit"
# A reload consumes one request, retains entry/target and reuses cached hosts.
for target in native gpui gpui-slim gpui-skwir; do
  : > "$TRACE"
  rm -f "$TRACE.session"
  REQUEST_RELOAD=0 task nsh NSH_TARGET="$target" NSH_ENTRY="SettingsBentoCapture.tsx"
  [ ! -e "$(cat "$TRACE.session")" ]
  case "$target" in
    native) command_args='dev SettingsBentoCapture.tsx' ;;
    gpui) command_args='run --target gpui SettingsBentoCapture.tsx' ;;
    gpui-slim) command_args='--dev-server ws://127.0.0.1:8791/ws' ;;
    gpui-skwir) command_args='--dev-server ws://127.0.0.1:8792/ws' ;;
  esac
  [ "$(grep -Fc -- "$command_args" "$TRACE")" = 2 ]
done
: > "$TRACE"
rm -f "$TRACE.session"
if REQUEST_RELOAD=4 task nsh NSH_TARGET=native > error.log 2>&1; then exit 1; fi
[ "$(grep -Fc 'dev App.tsx' "$TRACE")" = 1 ]
[ ! -e "$(cat "$TRACE.session")" ]

[ ! -e "$tmp/ignored" ]
echo 'NSH cache selection checks passed'
