#!/usr/bin/env bash
# Xcode build phase: embed the same native artifact used by Ptilo's Gobley bindings.
set -euo pipefail
repo=$(cd "$(dirname "$0")/../.." && pwd)
export PATH="$HOME/.cargo/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-/Volumes/BOX/rossi-target}
export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-1}
export RUSTC_WRAPPER=

manifest="$repo/vendor/ptilo/rust/Cargo.toml"
binaries=()
for arch in ${ARCHS:-$(uname -m)}; do
  case $arch in
    arm64) target=aarch64-apple-darwin ;;
    x86_64) target=x86_64-apple-darwin ;;
    *) echo "Unsupported macOS architecture: $arch" >&2; exit 1 ;;
  esac
  args=()
  dir="$CARGO_TARGET_DIR/release"
  if [[ $arch != "$(uname -m)" ]]; then
    args=(--target "$target")
    dir="$CARGO_TARGET_DIR/$target/release"
  fi
  if (( ${#args[@]} == 0 )); then
    cargo build --manifest-path "$manifest" --locked --release -p ptilo-uniffi
  else
    rustc=$(rustup which rustc)
    PATH="$(dirname "$rustc"):$PATH" RUSTC="$rustc" \
      cargo build --manifest-path "$manifest" --locked --release -p ptilo-uniffi "${args[@]}"
  fi
  binaries+=("$dir/libptilo_uniffi.dylib")
done

stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
binary="$stage/libptilo_uniffi.dylib"
if (( ${#binaries[@]} == 1 )); then
  cp "${binaries[0]}" "$binary"
else
  lipo -create "${binaries[@]}" -output "$binary"
fi
nm -gU "$binary" > "$stage/symbols"
grep -q ' _frb_get_rust_content_hash$' "$stage/symbols" || { echo 'Missing Ptilo FRB exports' >&2; exit 1; }
if [[ ${CODE_SIGNING_ALLOWED:-NO} == YES ]]; then
  codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY:--}" "$binary"
fi
frameworks="${TARGET_BUILD_DIR:?}/${FRAMEWORKS_FOLDER_PATH:?}"
mkdir -p "$frameworks"
install -m 755 "$binary" "$frameworks/libptilo_uniffi.dylib"
