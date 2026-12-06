#!/usr/bin/env bash
# Build the shared native library with its generated FRB exports for Flutter.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
ndk=$1
min_sdk=$2
output=$3
shift 3
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-/Volumes/BOX/rossi-target}
export PATH="$HOME/.cargo/bin:$PATH"
export RUSTC=$(rustup which rustc)
export PATH="$(dirname "$RUSTC"):$PATH"
export RUSTC_WRAPPER=

# AGP passes its resolved NDK path; the host tag differs across CI runners.
shopt -s nullglob
for bin in "$ndk"/toolchains/llvm/prebuilt/*/bin; do
  [[ -x "$bin/llvm-ar" ]] && break
done
[[ -n ${bin:-} && -x "$bin/llvm-ar" ]] || { echo "Missing LLVM toolchain in $ndk" >&2; exit 1; }

# This directory belongs exclusively to the Gradle task. Stage requested ABIs
# only, so a previous multi-ABI build cannot inject stale binaries into an APK.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
for platform in "$@"; do
  case "$platform" in
    android-arm64) abi=arm64-v8a; target=aarch64-linux-android; clang_target=$target ;;
    android-x64) abi=x86_64; target=x86_64-linux-android; clang_target=$target ;;
    android-arm) abi=armeabi-v7a; target=armv7-linux-androideabi; clang_target=armv7a-linux-androideabi ;;
    *) echo "Unsupported Flutter Android target: $platform" >&2; exit 1 ;;
  esac
  clang="$bin/$clang_target$min_sdk-clang"
  [[ -x "$clang" ]] || { echo "Missing Android compiler $clang" >&2; exit 1; }
  key=${target//-/_}
  upper=$(printf '%s' "$key" | tr '[:lower:]' '[:upper:]')
  env "CARGO_TARGET_${upper}_LINKER=$clang" "CC_$key=$clang" "CXX_$key=$clang++" "AR_$key=$bin/llvm-ar" \
    cargo build --manifest-path "$repo/vendor/ptilo/rust/Cargo.toml" --locked --release --target "$target" -p ptilo-uniffi
  lib="$CARGO_TARGET_DIR/$target/release/libptilo_uniffi.so"
  "$bin/llvm-nm" --dynamic --defined-only "$lib" > "$stage/$abi.symbols"
  for symbol in \
    frb_get_rust_content_hash \
    frb_pde_ffi_dispatcher_primary \
    uniffi_ptilo_uniffi_fn_func_open_android_database \
    Java_org_nsh07_pomodoro_di_PtiloAndroidTls_initializePlatformVerifier; do
    grep -q " $symbol\$" "$stage/$abi.symbols" || { echo "Missing $symbol in $lib" >&2; exit 1; }
  done
  mkdir -p "$stage/jniLibs/$abi"
  cp "$lib" "$stage/jniLibs/$abi/"
done
mkdir -p "$output"
# Remove only files owned by this task before replacing them.
for abi in armeabi-v7a arm64-v8a x86_64; do
  rm -f "$output/$abi/libptilo_uniffi.so"
done
cp -R "$stage/jniLibs/." "$output/"
