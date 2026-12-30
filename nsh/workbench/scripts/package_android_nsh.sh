#!/bin/bash
# Package Venire NSH Android APK and embed real `libptilo_uniffi.so` (arm64-v8a)
# into `lib/arm64-v8a/`, intentionally EXCLUDING Skwir runtime libraries.
#
# Pipeline:
#   1. Cross-compile `ptilo-uniffi` for `aarch64-linux-android` (release)
#      using CARGO_TARGET_DIR=<repo>/nsh/workbench/target (or caller override).
#   2. Package NSH Android APK via `nsh package --target android` (or reuse
#      existing APK when SKIP_NSH_PACKAGE=1).
#   3. Inject `lib/arm64-v8a/libptilo_uniffi.so` (and verify no Skwir `.so`).
#   4. Strip stale META-INF signature entries, run `zipalign -p -f 4`.
#   5. Re-sign with `Breeze-key.keystore` via Infisical secrets (or env vars).
#   6. Verify signature (`apksigner verify`) and ABI contents (`unzip -l`).
set -euo pipefail

WORKBENCH_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO_ROOT="$(cd "$WORKBENCH_DIR/../.." && pwd)"

OUT_DIR="${OUT_DIR:-$WORKBENCH_DIR/.nsh/out-android}"
APK_PATH="${APK_PATH:-$OUT_DIR/Venire.apk}"
RUST_WORKSPACE="${PTILO_RUST_WORKSPACE:-$REPO_ROOT/vendor/ptilo/rust}"
CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$REPO_ROOT/nsh/workbench/target}"
ANDROID_ABI="${ANDROID_ABI:-arm64-v8a}"
RUST_TARGET="${RUST_TARGET:-aarch64-linux-android}"
ANDROID_API="${ANDROID_API:-24}"
if [[ -z "${KEYSTORE_PATH:-}" ]]; then
  if [[ -f "$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore" ]]; then
    KEYSTORE_PATH="$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore"
  elif [[ -f "$REPO_ROOT/vendor/rossi/android/Breeze-key.keystore" ]]; then
    KEYSTORE_PATH="$REPO_ROOT/vendor/rossi/android/Breeze-key.keystore"
  else
    KEYSTORE_PATH="$REPO_ROOT/vendor/ptilo/flutter/android/app/Breeze-key.keystore"
  fi
fi
KEY_ALIAS="${ANDROID_KEY_ALIAS:-}"

export CARGO_TARGET_DIR

resolve_sdk_root() {
  for candidate in \
    "${ANDROID_HOME:-}" \
    "${ANDROID_SDK_ROOT:-}" \
    "$HOME/Library/Android/sdk" \
    "/Users/glow/Library/Android/sdk" \
    "/opt/homebrew/share/android-commandlinetools" \
    "/usr/local/share/android-commandlinetools"; do
    if [[ -n "$candidate" && -d "$candidate" ]]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  done
  return 1
}

SDK_ROOT="$(resolve_sdk_root || true)"
if [[ -z "$SDK_ROOT" ]]; then
  echo "error: Android SDK not found. Set ANDROID_HOME or ANDROID_SDK_ROOT (checked \$HOME/Library/Android/sdk, /Users/glow/Library/Android/sdk, /opt/homebrew/share/android-commandlinetools, /usr/local/share/android-commandlinetools)." >&2
  exit 1
fi

BUILD_TOOLS_DIR="$(find "$SDK_ROOT/build-tools" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)"
ZIPALIGN="${ZIPALIGN:-${BUILD_TOOLS_DIR:+$BUILD_TOOLS_DIR/zipalign}}"
APKSIGNER="${APKSIGNER:-${BUILD_TOOLS_DIR:+$BUILD_TOOLS_DIR/apksigner}}"

if [[ -z "$ZIPALIGN" || ! -x "$ZIPALIGN" ]]; then
  echo "error: zipalign not found at '${ZIPALIGN:-<empty>}'. Check ANDROID_HOME/build-tools under $SDK_ROOT or set ZIPALIGN." >&2
  exit 1
fi
if [[ -z "$APKSIGNER" || ! -x "$APKSIGNER" ]]; then
  echo "error: apksigner not found at '${APKSIGNER:-<empty>}'. Check ANDROID_HOME/build-tools under $SDK_ROOT or set APKSIGNER." >&2
  exit 1
fi

SO_SRC="${PTILO_UNIFFI_SO:-$CARGO_TARGET_DIR/$RUST_TARGET/release/libptilo_uniffi.so}"

if [[ "${SKIP_RUST_BUILD:-0}" != "1" ]]; then
  echo "==> Cross-compiling ptilo-uniffi ($RUST_TARGET, API $ANDROID_API, no Skwir)"
  if command -v cargo-ndk >/dev/null 2>&1; then
    cargo ndk \
      --target "$ANDROID_ABI" \
      --platform "$ANDROID_API" \
      --output-dir "$OUT_DIR/jniLibs" \
      build \
      --manifest-path "$RUST_WORKSPACE/Cargo.toml" \
      -p ptilo-uniffi \
      --release
    SO_SRC="$OUT_DIR/jniLibs/$ANDROID_ABI/libptilo_uniffi.so"
  else
    NDK_ROOT="${ANDROID_NDK_HOME:-$(find "$SDK_ROOT/ndk" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -n 1 || true)}"
    if [[ -z "$NDK_ROOT" || ! -d "$NDK_ROOT" ]]; then
      echo "error: neither cargo-ndk nor ANDROID_NDK_HOME found under $SDK_ROOT/ndk. Set ANDROID_NDK_HOME or install cargo-ndk." >&2
      exit 1
    fi
    HOST_TAG="$(uname -s | tr '[:upper:]' '[:lower:]')-$(uname -m)"
    TOOLCHAIN="$NDK_ROOT/toolchains/llvm/prebuilt/$HOST_TAG"
    [[ -d "$TOOLCHAIN" ]] || TOOLCHAIN="$NDK_ROOT/toolchains/llvm/prebuilt/darwin-x86_64"
    export CC_aarch64_linux_android="$TOOLCHAIN/bin/aarch64-linux-android${ANDROID_API}-clang"
    export AR_aarch64_linux_android="$TOOLCHAIN/bin/llvm-ar"
    export CARGO_TARGET_AARCH64_LINUX_ANDROID_LINKER="$CC_aarch64_linux_android"
    cargo build \
      --manifest-path "$RUST_WORKSPACE/Cargo.toml" \
      -p ptilo-uniffi \
      --target "$RUST_TARGET" \
      --release
  fi
fi

if [[ ! -f "$SO_SRC" ]]; then
  echo "error: missing libptilo_uniffi.so at $SO_SRC. Set PTILO_UNIFFI_SO or CARGO_TARGET_DIR (or run with SKIP_RUST_BUILD=0)." >&2
  exit 1
fi

if [[ "${SKIP_NSH_PACKAGE:-0}" != "1" ]]; then
  if ! command -v nsh >/dev/null 2>&1; then
    echo "error: nsh CLI not found in PATH. Add \$HOME/.nsh/bin to PATH or run with SKIP_NSH_PACKAGE=1." >&2
    exit 1
  fi
  echo "==> Packaging NSH Android APK to $OUT_DIR"
  mkdir -p "$OUT_DIR"
  (
    cd "$WORKBENCH_DIR"
    nsh package --target android --abi "$ANDROID_ABI" --offline -o "$OUT_DIR"
  )
fi

if [[ ! -f "$APK_PATH" ]]; then
  echo "error: APK not found at $APK_PATH. Set APK_PATH or OUT_DIR (or run with SKIP_NSH_PACKAGE=0)." >&2
  exit 1
fi

STAGE_DIR="$(mktemp -d "${TMPDIR:-/tmp}/venire-android-repack.XXXXXX")"
trap 'rm -rf "$STAGE_DIR"' EXIT

WORK_APK="$STAGE_DIR/Venire-unsigned.apk"
ALIGNED_APK="$STAGE_DIR/Venire-aligned.apk"
cp -f "$APK_PATH" "$WORK_APK"

mkdir -p "$STAGE_DIR/lib/$ANDROID_ABI"
cp -f "$SO_SRC" "$STAGE_DIR/lib/$ANDROID_ABI/libptilo_uniffi.so"
chmod 755 "$STAGE_DIR/lib/$ANDROID_ABI/libptilo_uniffi.so"

echo "==> Embedding lib/$ANDROID_ABI/libptilo_uniffi.so (removing stale signatures)"
zip -d "$WORK_APK" 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.DSA' 'META-INF/MANIFEST.MF' >/dev/null 2>&1 || true
(
  cd "$STAGE_DIR"
  # Store .so uncompressed (-0) so Android extractNativeLibs=false / direct mmap works cleanly.
  zip -u -0 "$WORK_APK" "lib/$ANDROID_ABI/libptilo_uniffi.so"
)

if command -v python3 >/dev/null 2>&1; then
  if python3 - "$WORK_APK" << 'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "r") as zf:
    hits = [n for n in zf.namelist() if "skwir" in n.lower()]
if hits:
    for h in hits:
        print(h, file=sys.stderr)
    sys.exit(1)
PY
  then
    :
  else
    echo "error: unexpected Skwir artifact detected in Android APK!" >&2
    exit 1
  fi
elif unzip -Z1 "$WORK_APK" | grep -iq 'skwir'; then
  echo "error: unexpected Skwir artifact detected in Android APK!" >&2
  exit 1
fi

echo "==> Aligning APK with zipalign"
"$ZIPALIGN" -p -f 4 "$WORK_APK" "$ALIGNED_APK"

sign_with_infisical_or_env() {
  local ks="$1"
  local out_apk="$2"

  if [[ -n "${ANDROID_STORE_PASSWORD:-}" && -n "${ANDROID_KEY_PASSWORD:-}" && -n "$KEY_ALIAS" ]]; then
    "$APKSIGNER" sign \
      --ks "$ks" \
      --ks-key-alias "$KEY_ALIAS" \
      --ks-pass "env:ANDROID_STORE_PASSWORD" \
      --key-pass "env:ANDROID_KEY_PASSWORD" \
      --out "$out_apk" \
      "$ALIGNED_APK"
    return 0
  fi

  if command -v infisical >/dev/null 2>&1; then
    echo "==> Fetching Android signing secrets via Infisical"
    infisical run --env="${INFISICAL_ENV:-prod}" -- bash -c '
      set -euo pipefail
      ks="$1"; aligned="$2"; out="$3"; apksigner="$4"
      alias_val="${ANDROID_KEY_ALIAS:-${KEY_ALIAS:-breeze}}"
      store_pass="${ANDROID_STORE_PASSWORD:-${KEYSTORE_PASSWORD:-}}"
      key_pass="${ANDROID_KEY_PASSWORD:-${KEY_PASSWORD:-$store_pass}}"
      if [[ -z "$store_pass" ]]; then
        echo "error: Infisical did not provide ANDROID_STORE_PASSWORD/KEYSTORE_PASSWORD" >&2
        exit 1
      fi
      export ANDROID_STORE_PASSWORD="$store_pass"
      export ANDROID_KEY_PASSWORD="$key_pass"
      "$apksigner" sign \
        --ks "$ks" \
        --ks-key-alias "$alias_val" \
        --ks-pass env:ANDROID_STORE_PASSWORD \
        --key-pass env:ANDROID_KEY_PASSWORD \
        --out "$out" \
        "$aligned"
    ' _ "$ks" "$ALIGNED_APK" "$out_apk" "$APKSIGNER"
    return 0
  fi

  local missing_env=()
  [[ -n "${ANDROID_STORE_PASSWORD:-}" ]] || missing_env+=("ANDROID_STORE_PASSWORD")
  [[ -n "${ANDROID_KEY_PASSWORD:-}" ]] || missing_env+=("ANDROID_KEY_PASSWORD")
  [[ -n "$KEY_ALIAS" ]] || missing_env+=("ANDROID_KEY_ALIAS")
  echo "error: signing credentials unavailable (missing: ${missing_env[*]}). Set those env vars or install/auth Infisical (INFISICAL_ENV=${INFISICAL_ENV:-prod})." >&2
  return 1
}

if [[ ! -f "$KEYSTORE_PATH" ]]; then
  echo "error: signing keystore not found at $KEYSTORE_PATH. Set KEYSTORE_PATH (e.g. $REPO_ROOT/vendor/rossi/android/Breeze-key.keystore or another release keystore)." >&2
  exit 1
fi

FINAL_TMP="$STAGE_DIR/Venire-signed.apk"
sign_with_infisical_or_env "$KEYSTORE_PATH" "$FINAL_TMP"
mv -f "$FINAL_TMP" "$APK_PATH"

echo "==> Verifying APK signature and native libs"
"$APKSIGNER" verify --print-certs "$APK_PATH"
unzip -l "$APK_PATH" "lib/$ANDROID_ABI/*.so"

VERIFY_SCRIPT="$WORKBENCH_DIR/scripts/verify_android_nsh_apk.sh"
if [[ "${SKIP_VERIFY:-0}" != "1" && -x "$VERIFY_SCRIPT" ]]; then
  echo "==> Running read-only APK self-check (verify_android_nsh_apk.sh)"
  "$VERIFY_SCRIPT" "$APK_PATH" --abi "$ANDROID_ABI" --require-tools
fi

echo "OK: $APK_PATH"
