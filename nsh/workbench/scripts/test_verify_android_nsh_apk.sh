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

echo "SUMMARY: $PASS passed, $FAIL failed"
[[ "$FAIL" -eq 0 ]]
