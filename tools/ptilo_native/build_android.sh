#!/usr/bin/env bash
# Build the shared native library with its generated FRB exports for Flutter.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
ndk=$1
min_sdk=$2
output=$3
shift 3
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$repo/nsh/workbench/target}
export PATH="$HOME/.cargo/bin:$PATH"
RUSTC=$(rustup which rustc)
export RUSTC
PATH="$(dirname "$RUSTC"):$PATH"
export RUSTC_WRAPPER=

# 本机 macOS 27 的 dyld 要求 LINKEDIT 8 字节对齐，而 cargo release 默认的
# `-C strip=debuginfo` 会让刚链接出来的 proc-macro dylib 字符串池落到 4 字节偏移；
# dyld 拒载后 rustc 只报一句 `E0463: can't find crate for syn/quote`，看不到真因。
# 与 vendor/rossi/hook/build.dart 的同一条 workaround 对齐，只在 Darwin 生效；
# 出货 .so 的符号仍由 AGP 的 native strip 任务剥掉，不影响包体积。
if [[ $(uname -s) == Darwin && -z ${CARGO_PROFILE_RELEASE_STRIP:-} ]]; then
  export CARGO_PROFILE_RELEASE_STRIP=none
fi

# macFUSE 卷上 cargo 并行写产物会偶发丢 rlib，编译到某个 crate 时才炸
# `E0463: can't find crate for X`，而且每次红的 crate 都不一样（历史实测：
# 同一棵依赖图 `-j 8` 必红、`-j 1` 才过）。别去清缓存，症状会一模一样再来一次。
# 与 vendor/rossi/hook/build.dart 的同一条兜底一致：只在用户没显式设
# CARGO_BUILD_JOBS 时按挂载卷类型注入 1。
if [[ -z ${CARGO_BUILD_JOBS:-} ]]; then
  while read -r mnt; do
    [[ -n $mnt ]] || continue
    if [[ "$CARGO_TARGET_DIR/" == "$mnt/"* ]]; then
      export CARGO_BUILD_JOBS=1
      echo "[ptilo-native] target 在 macFUSE 卷上（${CARGO_TARGET_DIR}），注入 CARGO_BUILD_JOBS=1 串行编译以避免丢 rlib" >&2
      break
    fi
  done < <(mount | grep -E 'macfuse|fusefs' | sed -E 's/^.* on (.*) \(.*$/\1/')
fi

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
  # xsh and the Go Hub are suspended (ADR-0031). Only stage the Rust library.
  # bash "$repo/tools/ptilo_native/build_xsh_android.sh" "$abi" "$clang" "$stage/jniLibs/$abi"
  cp "$lib" "$stage/jniLibs/$abi/"
done
mkdir -p "$output"
# Remove only files owned by this task before replacing them.
for abi in armeabi-v7a arm64-v8a x86_64; do
  rm -f "$output/$abi/libptilo_uniffi.so" "$output/$abi/libvenire_xsh.so" \
    "$output/$abi/libvenire_go_hub.so"
done
cp -R "$stage/jniLibs/." "$output/"
