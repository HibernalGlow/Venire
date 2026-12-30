#!/usr/bin/env bash
# Xcode build phase: embed the same native artifact used by Ptilo's Gobley bindings.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$repo/nsh/workbench/target}
if [[ -n ${CARGO_BUILD_JOBS:-} ]]; then
  export CARGO_BUILD_JOBS
fi
export RUSTC_WRAPPER=

# Debug / HMR 使用 dev profile（避免 flutter run --debug --hot 触发 4 分钟 release 优化）；
# Profile / Release 或未指定 CONFIGURATION 时保持 release。可用 PTILO_RUST_PROFILE 显式覆盖。
rust_profile=${PTILO_RUST_PROFILE:-}
if [[ -z $rust_profile ]]; then
  case ${CONFIGURATION:-Release} in
    Debug|debug) rust_profile=debug ;;
    *) rust_profile=release ;;
  esac
fi
cargo_profile_args=()
if [[ $rust_profile == release ]]; then
  cargo_profile_args=(--release)
else
  # Shrink dev cdylib (__TEXT + __LINKEDIT) while keeping strip=none for Cargo
  # so macOS dyld does not reject stripped proc-macro dylibs during build.
  export CARGO_PROFILE_DEV_DEBUG="${PTILO_DEV_DEBUG:-0}"
  export CARGO_PROFILE_DEV_OPT_LEVEL="${PTILO_DEV_OPT_LEVEL:-1}"
  export CARGO_PROFILE_DEV_STRIP=none
fi

log_file=${PTILO_EMBED_LOG:-/tmp/ptilo-embed-macos.log}
: > "$log_file"
log_step() {
  local line
  line="[ptilo-embed $(date +%H:%M:%S)] $*"
  echo "$line" >&2
  echo "$line" >> "$log_file"
}

manifest="$repo/vendor/ptilo/rust/Cargo.toml"
start_ts=$(date +%s)
log_step "profile=$rust_profile cfg=${CONFIGURATION:-Release} archs=${ARCHS:-$(uname -m)} jobs=${CARGO_BUILD_JOBS:-auto}"

binaries=()
for arch in ${ARCHS:-$(uname -m)}; do
  case $arch in
    arm64) target=aarch64-apple-darwin ;;
    x86_64) target=x86_64-apple-darwin ;;
    *) log_step "ERROR: Unsupported macOS architecture: $arch"; exit 1 ;;
  esac
  args=()
  dir="$CARGO_TARGET_DIR/$rust_profile"
  if [[ $arch != "$(uname -m)" ]]; then
    args=(--target "$target")
    dir="$CARGO_TARGET_DIR/$target/$rust_profile"
  fi
  log_step "cargo build ($arch, $rust_profile) -> $dir/libptilo_uniffi.dylib"
  if (( ${#args[@]} == 0 )); then
    cargo build --manifest-path "$manifest" --locked ${cargo_profile_args[@]+"${cargo_profile_args[@]}"} -p ptilo-uniffi 2>&1 | tee -a "$log_file" >&2
  else
    rustc=$(rustup which rustc)
    PATH="$(dirname "$rustc"):$PATH" RUSTC="$rustc" \
      cargo build --manifest-path "$manifest" --locked ${cargo_profile_args[@]+"${cargo_profile_args[@]}"} -p ptilo-uniffi "${args[@]}" 2>&1 | tee -a "$log_file" >&2
  fi
  binaries+=("$dir/libptilo_uniffi.dylib")
done

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
binary="$stage/libptilo_uniffi.dylib"
if (( ${#binaries[@]} == 1 )); then
  cp "${binaries[0]}" "$binary"
else
  log_step "lipo merge (${#binaries[@]} archs)"
  lipo -create "${binaries[@]}" -output "$binary"
fi
if [[ "${PTILO_STRIP_DYLIB:-1}" != "0" ]]; then
  log_step "strip -x"
  xcrun strip -x "$binary"
fi
log_step "verifying FRB exports"
nm -gU "$binary" > "$stage/symbols"
grep -q ' _frb_get_rust_content_hash$' "$stage/symbols" || { log_step "ERROR: Missing Ptilo FRB exports"; exit 1; }
if [[ ${CODE_SIGNING_ALLOWED:-NO} == YES ]]; then
  log_step "codesign"
  codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY:--}" "$binary"
fi
frameworks="${TARGET_BUILD_DIR:?}/${FRAMEWORKS_FOLDER_PATH:?}"
mkdir -p "$frameworks"
install -m 755 "$binary" "$frameworks/libptilo_uniffi.dylib"
elapsed=$(( $(date +%s) - start_ts ))
log_step "done in ${elapsed}s -> $frameworks/libptilo_uniffi.dylib"
