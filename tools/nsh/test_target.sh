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
unset GIT_DIR GIT_WORK_TREE GIT_COMMON_DIR
git init -q
mkdir -p bin tools/nsh nsh/workbench/{hosts/venire-skwir-gpui-host,ext} BOX
export PATH="$tmp/bin:$PATH" TRACE="$tmp/trace" CARGO_TARGET_DIR="$tmp/ignored"
local_dir="$tmp/nsh/workbench/target"
box_dir="$tmp/BOX/rossi-target"
sed "s|/opt/homebrew/opt/rustup/bin|$tmp/bin|g" "$repo/Taskfile.yml" > Taskfile.yml
sed "s|/opt/homebrew/opt/rustup/bin|$tmp/bin|g" "$repo/tools/nsh/dev_gpui.sh" > tools/nsh/dev_gpui.sh
sed "s|^box=/Volumes/BOX|box=$tmp/BOX|" "$repo/tools/nsh/target.sh" > tools/nsh/target.sh
cp "$repo/tools/nsh/launch_tui.sh" tools/nsh/
cat > bin/cargo <<'STUB'
#!/usr/bin/env bash
set -eu
echo "cargo $CARGO_TARGET_DIR $*" >> "$TRACE"
case "$*" in
  *hosts/*)
    host=$(basename "$(dirname "$3")")
    mkdir -p "$CARGO_TARGET_DIR/debug"
    cp "$PWD/../../bin/nsh" "$CARGO_TARGET_DIR/debug/$host"
    ;;
esac
STUB
cat > bin/nsh <<'STUB'
#!/usr/bin/env bash
echo "$(basename "$0") $CARGO_TARGET_DIR ${VENIRE_BREEZE_FFI_LIB:-} $*" >> "$TRACE"
STUB
chmod +x bin/cargo bin/nsh
expect() { grep -Fq -- "$1" "$TRACE" || { cat "$TRACE"; exit 1; }; }

# Neither a legacy auto mode nor a mounted disk changes NSH's default.
task target:auto
task build:breeze:nsh
expect "cargo $local_dir build"
task target:box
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
task build:breeze:nsh
expect "cargo $box_dir build"
task target:local
: > "$TRACE"
task nsh NSH_TARGET=gpui-slim
expect "venire-gpui-host-slim $local_dir"
[ ! -e "$tmp/ignored" ]
echo 'NSH cache selection checks passed'
