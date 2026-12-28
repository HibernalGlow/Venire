#!/usr/bin/env bash
# Zero-dependency self-test for verify_android_nsh_apk.sh CLI edge cases (NSH-42 R43).
# Does NOT require Android SDK, adb, real APK, or signing credentials.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET="$SCRIPT_DIR/verify_android_nsh_apk.sh"

PASS=0
FAIL=0

assert_exit() {
  local name="$1"
  local expected="$2"
  shift 2
  set +e
  local out
  out="$("$@" 2>&1)"
  local rc=$?
  set -e
  if [[ "$rc" -ne "$expected" ]]; then
    echo "FAIL [$name]: expected exit $expected, got $rc" >&2
    printf '  output: %s\n' "$out" >&2
    FAIL=$((FAIL + 1))
    return 1
  fi
  echo "PASS [$name]: exit=$rc"
  PASS=$((PASS + 1))
}

assert_exit_and_contains() {
  local name="$1"
  local expected="$2"
  local needle="$3"
  shift 3
  set +e
  local out
  out="$("$@" 2>&1)"
  local rc=$?
  set -e
  if [[ "$rc" -ne "$expected" ]]; then
    echo "FAIL [$name]: expected exit $expected, got $rc" >&2
    printf '  output: %s\n' "$out" >&2
    FAIL=$((FAIL + 1))
    return 1
  fi
  if [[ "$out" != *"$needle"* ]]; then
    echo "FAIL [$name]: output missing '$needle'" >&2
    printf '  output: %s\n' "$out" >&2
    FAIL=$((FAIL + 1))
    return 1
  fi
  echo "PASS [$name]: exit=$rc, contains='$needle'"
  PASS=$((PASS + 1))
}

# 1. --help
assert_exit_and_contains "help" 0 "Usage:" "$TARGET" --help

# 2. Missing --abi value (must exit 2, never bash unbound variable)
assert_exit_and_contains "missing_abi_value" 2 "--abi requires a value" "$TARGET" --abi

# 3. --abi followed by another flag
assert_exit_and_contains "abi_flag_as_value" 2 "--abi requires a value" "$TARGET" --abi --json

# 4. Missing --pkg value
assert_exit_and_contains "missing_pkg_value" 2 "--pkg requires a value" "$TARGET" --pkg

# 5. Unknown option
assert_exit_and_contains "unknown_option" 2 "Unknown option" "$TARGET" --bogus-flag

# 6. Non-existent APK (human-readable mode)
MISSING_APK="/tmp/definitely-missing-venire-test-$$.apk"
assert_exit_and_contains "missing_apk_text" 1 "APK not found" "$TARGET" "$MISSING_APK"

# 7. Non-existent APK (--json mode)
set +e
JSON_OUT="$("$TARGET" "$MISSING_APK" --json)"
JSON_RC=$?
set -e
if [[ "$JSON_RC" -ne 1 ]]; then
  echo "FAIL [missing_apk_json]: expected exit 1, got $JSON_RC" >&2
  FAIL=$((FAIL + 1))
else
  if command -v python3 >/dev/null 2>&1; then
    if python3 - "$JSON_OUT" << 'PY'
import json, sys
data = json.loads(sys.argv[1])
assert data["ok"] is False
assert data["apk_exists"] is False
assert data["failures"] >= 1
PY
    then
      echo "PASS [missing_apk_json]: exit=1, valid JSON with ok=false & apk_exists=false"
      PASS=$((PASS + 1))
    else
      echo "FAIL [missing_apk_json]: invalid JSON payload" >&2
      FAIL=$((FAIL + 1))
    fi
  else
    assert_exit "missing_apk_json_fallback" 1 "$TARGET" "$MISSING_APK" --json
  fi
fi

# 8-12. Synthetic APK archive tests (zero SDK/adb/signing deps)
if command -v python3 >/dev/null 2>&1; then
  SYNTH_DIR="$(mktemp -d "${TMPDIR:-/tmp}/venire-apk-selftest.XXXXXX")"
  trap 'rm -rf "$SYNTH_DIR"' EXIT

  make_synth_apk() {
    local out_path="$1"
    local mode="$2"
    python3 - "$out_path" "$mode" << 'PY'
import sys, zipfile
out_path, mode = sys.argv[1], sys.argv[2]
so_compress = zipfile.ZIP_DEFLATED if mode == "deflated_so" else zipfile.ZIP_STORED
with zipfile.ZipFile(out_path, "w") as zf:
    zf.writestr("lib/arm64-v8a/libnsh.so", b"nsh-dummy", compress_type=zipfile.ZIP_STORED)
    zf.writestr("lib/arm64-v8a/libptilo_uniffi.so", b"ptilo-dummy", compress_type=so_compress)
    if mode == "skwir_so":
        zf.writestr("lib/arm64-v8a/libvenire_skwir_view.so", b"bad", compress_type=zipfile.ZIP_STORED)
    elif mode == "skwir_asset_upper":
        zf.writestr("assets/SKWIR/config.json", b"{}", compress_type=zipfile.ZIP_STORED)
PY
  }

  CLEAN_APK="$SYNTH_DIR/clean.apk"
  make_synth_apk "$CLEAN_APK" "clean"
  set +e
  CLEAN_JSON="$("$TARGET" "$CLEAN_APK" --json)"
  CLEAN_RC=$?
  set -e
  if python3 - "$CLEAN_JSON" << 'PY'
import json, sys
d = json.loads(sys.argv[1])
assert d["required_so_present"] is True, d
assert d["required_so_stored"] is True, d
assert d["skwir_entries"] == [], d["skwir_entries"]
# Unsigned synthetic zips lack AndroidManifest/signature; allow only pkg/sig failures when SDK tools exist.
unexpected = [m for m in d["messages"] if m.startswith("FAIL:") and "Package name" not in m and "signature" not in m]
assert unexpected == [], unexpected
PY
  then
    echo "PASS [clean_apk_zero_skwir]: rc=$CLEAN_RC, skwir_entries=[], so stored"
    PASS=$((PASS + 1))
  else
    echo "FAIL [clean_apk_zero_skwir]: rc=$CLEAN_RC out=$CLEAN_JSON" >&2
    FAIL=$((FAIL + 1))
  fi

  SKWIR_NAMED_APK="$SYNTH_DIR/skwir-named-clean.apk"
  make_synth_apk "$SKWIR_NAMED_APK" "clean"
  set +e
  NAMED_JSON="$("$TARGET" "$SKWIR_NAMED_APK" --json)"
  NAMED_RC=$?
  set -e
  if python3 - "$NAMED_JSON" << 'PY'
import json, sys
d = json.loads(sys.argv[1])
assert d["skwir_entries"] == [], d["skwir_entries"]
unexpected = [m for m in d["messages"] if m.startswith("FAIL:") and "Package name" not in m and "signature" not in m]
assert unexpected == [], unexpected
PY
  then
    echo "PASS [apk_path_contains_skwir_no_false_positive]: rc=$NAMED_RC, skwir_entries=[]"
    PASS=$((PASS + 1))
  else
    echo "FAIL [apk_path_contains_skwir_no_false_positive]: rc=$NAMED_RC out=$NAMED_JSON" >&2
    FAIL=$((FAIL + 1))
  fi

  SKWIR_SO_APK="$SYNTH_DIR/has-skwir-so.apk"
  make_synth_apk "$SKWIR_SO_APK" "skwir_so"
  set +e
  BAD_SO_JSON="$("$TARGET" "$SKWIR_SO_APK" --json)"
  BAD_SO_RC=$?
  set -e
  if [[ "$BAD_SO_RC" -eq 1 ]] && python3 - "$BAD_SO_JSON" << 'PY'
import json, sys
d = json.loads(sys.argv[1])
assert d["ok"] is False
assert d["skwir_entries"] == ["lib/arm64-v8a/libvenire_skwir_view.so"], d["skwir_entries"]
assert any("Skwir artifact" in m for m in d["messages"]), d["messages"]
PY
  then
    echo "PASS [apk_contains_skwir_so_fails]: exit=1, detected libvenire_skwir_view.so"
    PASS=$((PASS + 1))
  else
    echo "FAIL [apk_contains_skwir_so_fails]: rc=$BAD_SO_RC out=$BAD_SO_JSON" >&2
    FAIL=$((FAIL + 1))
  fi

  SKWIR_ASSET_APK="$SYNTH_DIR/has-skwir-asset.apk"
  make_synth_apk "$SKWIR_ASSET_APK" "skwir_asset_upper"
  set +e
  BAD_ASSET_JSON="$("$TARGET" "$SKWIR_ASSET_APK" --json)"
  BAD_ASSET_RC=$?
  set -e
  if [[ "$BAD_ASSET_RC" -eq 1 ]] && python3 - "$BAD_ASSET_JSON" << 'PY'
import json, sys
d = json.loads(sys.argv[1])
assert d["ok"] is False
assert d["skwir_entries"] == ["assets/SKWIR/config.json"], d["skwir_entries"]
PY
  then
    echo "PASS [apk_contains_skwir_asset_fails]: exit=1, detected assets/SKWIR/config.json"
    PASS=$((PASS + 1))
  else
    echo "FAIL [apk_contains_skwir_asset_fails]: rc=$BAD_ASSET_RC out=$BAD_ASSET_JSON" >&2
    FAIL=$((FAIL + 1))
  fi

  DEFLATED_APK="$SYNTH_DIR/deflated-so.apk"
  make_synth_apk "$DEFLATED_APK" "deflated_so"
  set +e
  DEFLATED_JSON="$("$TARGET" "$DEFLATED_APK" --json)"
  DEFLATED_RC=$?
  set -e
  if [[ "$DEFLATED_RC" -eq 1 ]] && python3 - "$DEFLATED_JSON" << 'PY'
import json, sys
d = json.loads(sys.argv[1])
assert d["ok"] is False
assert d["required_so_present"] is True
assert d["required_so_stored"] is False
PY
  then
    echo "PASS [apk_deflated_ptilo_so_fails]: exit=1, required_so_stored=false"
    PASS=$((PASS + 1))
  else
    echo "FAIL [apk_deflated_ptilo_so_fails]: rc=$DEFLATED_RC out=$DEFLATED_JSON" >&2
    FAIL=$((FAIL + 1))
  fi
fi

echo "SUMMARY: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
