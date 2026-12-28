#!/usr/bin/env bash
# Read-only verification script for Venire NSH Android APK (NSH-42 R38–R40).
# Strictly read-only: NEVER modifies APKs, never signs, contains zero secrets.
#
# Checks:
#   1. APK file exists and is readable.
#   2. Package name matches expected ID (default: io.github.hibernalglow.venire).
#   3. Native `.so` list includes lib/<abi>/libptilo_uniffi.so (stored uncompressed).
#   4. Zero Skwir artifacts anywhere inside the APK archive.
#   5. APK signature verification & certificate SHA-256 fingerprint (apksigner).
#   6. Optional `--adb` flag: read-only connected-device package & logcat hint check.
#   7. Optional `--json` flag: emit machine-readable JSON summary (zero secrets).
#
# Usage:
#   ./scripts/verify_android_nsh_apk.sh [path/to/Venire.apk] [--abi arm64-v8a] [--pkg io.github.hibernalglow.venire] [--adb] [--require-tools] [--json]
set -euo pipefail

WORKBENCH_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APK_PATH="${APK_PATH:-$WORKBENCH_DIR/.nsh/out-android/Venire.apk}"
EXPECTED_ABI="${ANDROID_ABI:-arm64-v8a}"
EXPECTED_PKG="${EXPECTED_PKG:-io.github.hibernalglow.venire}"
CHECK_ADB=0
REQUIRE_TOOLS=0
JSON_MODE=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --abi)
      if [[ $# -lt 2 || -z "${2:-}" || "${2:0:1}" == "-" ]]; then
        echo "ERROR: --abi requires a value (e.g. --abi arm64-v8a) / --abi 缺少参数值" >&2
        exit 2
      fi
      EXPECTED_ABI="$2"
      shift 2
      ;;
    --pkg)
      if [[ $# -lt 2 || -z "${2:-}" || "${2:0:1}" == "-" ]]; then
        echo "ERROR: --pkg requires a value (e.g. --pkg io.github.hibernalglow.venire) / --pkg 缺少参数值" >&2
        exit 2
      fi
      EXPECTED_PKG="$2"
      shift 2
      ;;
    --adb)
      CHECK_ADB=1
      shift
      ;;
    --require-tools)
      REQUIRE_TOOLS=1
      shift
      ;;
    --json)
      JSON_MODE=1
      shift
      ;;
    -h|--help)
      sed -n '2,16p' "$0"
      exit 0
      ;;
    -*)
      echo "ERROR: Unknown option '$1' (use --help) / 未知参数 '$1'（请使用 --help 查看用法）" >&2
      exit 2
      ;;
    *)
      APK_PATH="$1"
      shift
      ;;
  esac
done

FAILURES=0
APK_EXISTS=0
APK_SIZE_BYTES=0
ACTUAL_PKG=""
REQUIRED_SO="lib/$EXPECTED_ABI/libptilo_uniffi.so"
REQUIRED_SO_PRESENT=0
REQUIRED_SO_STORED=0
REQUIRED_SO_SIZE_BYTES=0
NATIVE_LIBS_NL=""
SKWIR_HITS=""
SIGNATURE_VERIFIED=0
SIGNER_DN=""
CERT_SHA256=""
WARNINGS_NL=""

fail() {
  if [[ "$JSON_MODE" -eq 0 ]]; then
    echo "FAIL: $*" >&2
  fi
  WARNINGS_NL+=$'FAIL: '"$*"$'\n'
  FAILURES=$((FAILURES + 1))
}
warn() {
  if [[ "$JSON_MODE" -eq 0 ]]; then
    echo "WARN: $*" >&2
  fi
  WARNINGS_NL+=$'WARN: '"$*"$'\n'
}
ok() {
  if [[ "$JSON_MODE" -eq 0 ]]; then
    echo "OK:   $*"
  fi
}
info_line() {
  if [[ "$JSON_MODE" -eq 0 ]]; then
    echo "$@"
  fi
}

emit_json() {
  python3 - "$APK_PATH" "$APK_EXISTS" "$APK_SIZE_BYTES" "$EXPECTED_PKG" "$ACTUAL_PKG" \
    "$EXPECTED_ABI" "$REQUIRED_SO" "$REQUIRED_SO_PRESENT" "$REQUIRED_SO_STORED" \
    "$REQUIRED_SO_SIZE_BYTES" "$NATIVE_LIBS_NL" "$SKWIR_HITS" \
    "$SIGNATURE_VERIFIED" "$SIGNER_DN" "$CERT_SHA256" "$FAILURES" "$WARNINGS_NL" << 'PY'
import json, sys

(
    apk_path, apk_exists, apk_size, expected_pkg, actual_pkg,
    abi, req_so, req_present, req_stored, req_size,
    native_libs_nl, skwir_hits, sig_verified, signer_dn, cert_sha256,
    failures, warnings_nl
) = sys.argv[1:]

payload = {
    "ok": int(failures) == 0,
    "failures": int(failures),
    "apk_path": apk_path,
    "apk_exists": apk_exists == "1",
    "apk_size_bytes": int(apk_size),
    "expected_package": expected_pkg,
    "actual_package": actual_pkg or None,
    "abi": abi,
    "required_so": req_so,
    "required_so_present": req_present == "1",
    "required_so_stored": req_stored == "1",
    "required_so_size_bytes": int(req_size),
    "native_libs": [line.strip() for line in native_libs_nl.splitlines() if line.strip()],
    "skwir_entries": [line.strip() for line in skwir_hits.splitlines() if line.strip()],
    "signature_verified": sig_verified == "1",
    "signer_dn": signer_dn or None,
    "cert_sha256": cert_sha256 or None,
    "messages": [line for line in warnings_nl.splitlines() if line.strip()],
}
print(json.dumps(payload, ensure_ascii=False, indent=2))
PY
}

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

resolve_build_tool() {
  local tool="$1"
  local found=""
  for root in \
    "${ANDROID_HOME:-}" \
    "${ANDROID_SDK_ROOT:-}" \
    "$HOME/Library/Android/sdk" \
    "/Users/glow/Library/Android/sdk" \
    "/opt/homebrew/share/android-commandlinetools" \
    "/usr/local/share/android-commandlinetools"; do
    [[ -n "$root" && -d "$root/build-tools" ]] || continue
    found="$(find "$root/build-tools" -mindepth 2 -maxdepth 2 -type f -name "$tool" -perm -111 2>/dev/null | sort -V | tail -n 1 || true)"
    if [[ -n "$found" ]]; then
      printf '%s\n' "$found"
      return 0
    fi
  done
  return 1
}

resolve_java_home() {
  for candidate in \
    "${JAVA_HOME:-}" \
    "/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home" \
    "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" \
    "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home" \
    "/Library/Java/JavaVirtualMachines/openjdk-21.jdk/Contents/Home" \
    "/Library/Java/JavaVirtualMachines/openjdk-17.jdk/Contents/Home" \
    "/usr/local/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home"; do
    if [[ -n "$candidate" && -x "$candidate/bin/java" ]]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  done
  return 1
}

SDK_ROOT="$(resolve_sdk_root || true)"

APKSIGNER="${APKSIGNER:-$(command -v apksigner || true)}"
if [[ -z "$APKSIGNER" ]]; then
  APKSIGNER="$(resolve_build_tool apksigner || true)"
fi

AAPT2="${AAPT2:-$(command -v aapt2 || true)}"
if [[ -z "$AAPT2" ]]; then
  AAPT2="$(resolve_build_tool aapt2 || true)"
fi

if ! command -v java >/dev/null 2>&1 || ! java -version >/dev/null 2>&1; then
  JAVA_HOME_FOUND="$(resolve_java_home || true)"
  if [[ -n "$JAVA_HOME_FOUND" ]]; then
    export JAVA_HOME="$JAVA_HOME_FOUND"
    export PATH="$JAVA_HOME/bin:$PATH"
  fi
fi

info_line "==> [1/5] APK archive check: $APK_PATH"
if [[ ! -f "$APK_PATH" ]]; then
  fail "APK not found at $APK_PATH"
  if [[ "$JSON_MODE" -eq 1 ]]; then
    emit_json
  else
    echo "DONE: $FAILURES failure(s)." >&2
  fi
  exit 1
fi
APK_EXISTS=1
APK_SIZE_BYTES="$(wc -c < "$APK_PATH" | tr -d ' ')"
ok "Found APK ($APK_SIZE_BYTES bytes)"

info_line "==> [2/5] Package name check (expected: $EXPECTED_PKG)"
if [[ -n "$AAPT2" && -x "$AAPT2" ]]; then
  BADGING="$("$AAPT2" dump badging "$APK_PATH" 2>/dev/null || true)"
  ACTUAL_PKG="$(printf '%s\n' "$BADGING" | sed -n "s/^package: name='\([^']*\)'.*/\1/p" | head -n 1)"
  if [[ "$ACTUAL_PKG" == "$EXPECTED_PKG" ]]; then
    ok "Package name matches: $ACTUAL_PKG"
  else
    fail "Package name mismatch: got '${ACTUAL_PKG:-<empty>}', expected '$EXPECTED_PKG'"
  fi
elif [[ "$REQUIRE_TOOLS" -eq 1 ]]; then
  fail "aapt2 not found (--require-tools enabled)"
else
  warn "aapt2 not found; skipping package name check"
fi

info_line "==> [3/5] Native .so list check (ABI: $EXPECTED_ABI)"
if command -v unzip >/dev/null 2>&1; then
  SO_LIST="$(unzip -l "$APK_PATH" 'lib/*' 2>/dev/null || true)"
  if [[ "$JSON_MODE" -eq 0 ]]; then
    printf '%s\n' "$SO_LIST"
  fi
  NATIVE_LIBS_NL="$(printf '%s\n' "$SO_LIST" | awk '/lib\/.*\.so$/ {print $NF}')"
  if printf '%s\n' "$SO_LIST" | grep -q "$REQUIRED_SO"; then
    REQUIRED_SO_PRESENT=1
    ok "Found required native library: $REQUIRED_SO"
  else
    fail "Missing required native library: $REQUIRED_SO"
  fi
else
  fail "unzip command not found"
fi

if command -v python3 >/dev/null 2>&1; then
  COMP_INFO="$(python3 - "$APK_PATH" "$EXPECTED_ABI" << 'PY' || true
import sys, zipfile
apk_path, abi = sys.argv[1], sys.argv[2]
target = f"lib/{abi}/libptilo_uniffi.so"
with zipfile.ZipFile(apk_path, "r") as zf:
    info = zf.getinfo(target)
    print(f"{info.compress_type}|{info.file_size}")
PY
)"
  if [[ -n "$COMP_INFO" ]]; then
    COMP_TYPE="${COMP_INFO%%|*}"
    REQUIRED_SO_SIZE_BYTES="${COMP_INFO##*|}"
    if [[ "$COMP_TYPE" == "0" ]]; then
      REQUIRED_SO_STORED=1
      ok "$REQUIRED_SO is ZIP_STORED (uncompressed, $REQUIRED_SO_SIZE_BYTES bytes)"
    else
      fail "$REQUIRED_SO compress_type=$COMP_TYPE (expected ZIP_STORED=0)"
    fi
  else
    fail "Native .so compression check failed"
  fi
fi

info_line "==> [4/5] Zero Skwir artifact check"
SKWIR_CHECK_DONE=0
if command -v python3 >/dev/null 2>&1; then
  SKWIR_HITS="$(python3 - "$APK_PATH" << 'PY' || true
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "r") as zf:
    for name in zf.namelist():
        if "skwir" in name.lower():
            print(name)
PY
)"
  SKWIR_CHECK_DONE=1
elif command -v unzip >/dev/null 2>&1; then
  SKWIR_HITS="$(unzip -Z1 "$APK_PATH" 2>/dev/null | grep -i 'skwir' || true)"
  SKWIR_CHECK_DONE=1
fi
if [[ "$SKWIR_CHECK_DONE" -eq 1 ]]; then
  if [[ -n "$SKWIR_HITS" ]]; then
    if [[ "$JSON_MODE" -eq 0 ]]; then
      printf '%s\n' "$SKWIR_HITS" >&2
    fi
    fail "Detected unexpected Skwir artifact(s) inside APK!"
  else
    ok "Zero Skwir entries in APK archive"
  fi
else
  fail "Neither python3 nor unzip available for zero-Skwir archive check"
fi

info_line "==> [5/5] Signature & SHA-256 certificate fingerprint check"
if [[ -n "$APKSIGNER" && -x "$APKSIGNER" ]]; then
  if CERT_OUT="$("$APKSIGNER" verify --print-certs "$APK_PATH" 2>&1)"; then
    SIGNATURE_VERIFIED=1
    SIGNER_DN="$(printf '%s\n' "$CERT_OUT" | sed -n 's/^.*certificate DN: //p' | head -n 1)"
    CERT_SHA256="$(printf '%s\n' "$CERT_OUT" | sed -n 's/^.*certificate SHA-256 digest: //p' | head -n 1)"
    if [[ "$JSON_MODE" -eq 0 ]]; then
      printf '%s\n' "$CERT_OUT"
    fi
    ok "APK signature verified"
  else
    if [[ "$JSON_MODE" -eq 0 ]]; then
      printf '%s\n' "$CERT_OUT" >&2
    fi
    fail "APK signature verification failed"
  fi
elif [[ "$REQUIRE_TOOLS" -eq 1 ]]; then
  fail "apksigner not found (--require-tools enabled)"
else
  warn "apksigner not found; skipping signature fingerprint check"
fi

if [[ "$CHECK_ADB" -eq 1 ]]; then
  info_line "==> [ADB] Read-only device smoke inspection"
  if ! command -v adb >/dev/null 2>&1; then
    warn "adb not found; skipping live device checks"
  elif ! adb get-state >/dev/null 2>&1; then
    warn "No Android device connected via adb"
  else
    ok "Device connected: $(adb get-state)"
    if PM_PATH="$(adb shell pm path "$EXPECTED_PKG" 2>/dev/null | tr -d '\r')" && [[ -n "$PM_PATH" ]]; then
      ok "Installed package found: $PM_PATH"
    else
      warn "Package '$EXPECTED_PKG' is not currently installed on device"
    fi
    info_line "INFO: Recommended logcat smoke filter:"
    info_line "      adb logcat -c && adb logcat -v time | grep -E \"venire|ptilo|FREYA_HOME|init_android_paths|on_back_press|safe_area|skwir|AndroidRuntime|FATAL\""
  fi
fi

if [[ "$JSON_MODE" -eq 1 ]]; then
  emit_json
  [[ "$FAILURES" -eq 0 ]] && exit 0 || exit 1
fi

if [[ "$FAILURES" -gt 0 ]]; then
  echo "DONE: $FAILURES failure(s)." >&2
  exit 1
fi
echo "DONE: All read-only APK checks passed."
