#!/bin/bash
# Xcode supplies ARCHS, target paths, configuration and signing identity.
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$root"
export PATH="$PATH:$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin"
export CARGO_TARGET_DIR="${SKWIR_TARGET_DIR:-/Volumes/BOX/rossi-target/venire-skwir-011}"
if [[ ! -d /Volumes/BOX && -z "${SKWIR_TARGET_DIR:-}" ]]; then
  export CARGO_TARGET_DIR="$root/build/skwir/target"
fi
export RUSTC_WRAPPER="" CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-4}"
export CARGO_PROFILE_DEV_DEBUG="${SKWIR_DEV_DEBUG:-0}"
export CARGO_PROFILE_DEV_OPT_LEVEL="${SKWIR_DEV_OPT_LEVEL:-1}"
export CARGO_PROFILE_DEV_INCREMENTAL=false
# Keep Cargo strip=none so macOS dyld does not reject stripped proc-macro dylibs;
# final cdylib stripping (`strip -x`) happens in package_macos.sh before codesign.
export CARGO_PROFILE_DEV_STRIP=none
export CARGO_PROFILE_RELEASE_DEBUG=0 CARGO_PROFILE_RELEASE_STRIP=debuginfo
src="$(python3 tools/skwir/prepare.py)"
echo "==> Building embedded Skwir from $src"
profile=debug
args=(--locked --manifest-path "$src/Cargo.toml" -p skwir-macos-view -p skwir-archive-worker)
if [[ "$CONFIGURATION" != Debug* ]]; then
  profile=release
  args+=(--release)
fi
libs=()
workers=()
for arch in ${ARCHS:-$(uname -m)}; do
  case "$arch" in
    arm64) triple=aarch64-apple-darwin ;;
    x86_64) triple=x86_64-apple-darwin ;;
    *) echo "Unsupported Skwir target: $arch" >&2; exit 1 ;;
  esac
  if [[ "$arch" == "$(uname -m)" ]]; then
    cargo build "${args[@]}"
    out="$CARGO_TARGET_DIR/$profile"
  else
    cargo build "${args[@]}" --target "$triple"
    out="$CARGO_TARGET_DIR/$triple/$profile"
  fi
  libs+=("$out/libvenire_skwir_view.dylib")
  workers+=("$out/skwir-archive-worker")
done
# shellcheck source=package_macos.sh
source "$root/tools/skwir/package_macos.sh"
