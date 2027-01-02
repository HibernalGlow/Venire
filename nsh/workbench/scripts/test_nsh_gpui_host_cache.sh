#!/bin/bash
# Offline self-test & static validation suite for NSH-89 (CI GPUI Host + Lock Hash cache reuse).
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
WORKBENCH_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
REPO_ROOT="$(cd "$WORKBENCH_DIR/../.." && pwd)"

HASH_SCRIPT="$SCRIPT_DIR/nsh_gpui_host_hash.sh"
CACHE_SCRIPT="$SCRIPT_DIR/nsh_gpui_host_cache.sh"
WORKFLOW_FILE="$REPO_ROOT/.github/workflows/nsh-gpui-host.yml"

pass() { printf '  [PASS] %s\n' "$1"; }
fail() { printf '  [FAIL] %s\n' "$1" >&2; exit 1; }

echo "==> 1. Shell syntax checks (bash -n)"
bash -n "$HASH_SCRIPT" && pass "bash -n nsh_gpui_host_hash.sh"
bash -n "$CACHE_SCRIPT" && pass "bash -n nsh_gpui_host_cache.sh"
bash -n "$0" && pass "bash -n test_nsh_gpui_host_cache.sh"

echo "==> 2. Workflow YAML & dependency parity checks"
python3 - "$WORKFLOW_FILE" "$WORKBENCH_DIR/nsh.json" <<'PY'
import json
import pathlib
import sys
import yaml

wf_path = pathlib.Path(sys.argv[1])
nsh_json_path = pathlib.Path(sys.argv[2])

wf = yaml.safe_load(wf_path.read_text(encoding="utf-8"))
assert wf["name"] == "NSH GPUI Host (macOS arm64)", f"unexpected workflow name: {wf.get('name')}"

on_cfg = wf.get("on", wf.get(True))
assert isinstance(on_cfg, dict), "missing 'on' trigger config"
for evt in ("push", "pull_request"):
    paths = on_cfg[evt]["paths"]
    assert "nsh/.cargo/**" in paths, f"{evt}.paths missing nsh/.cargo/**"
    assert "nsh/workbench/scripts/nsh_gpui_host_hash.sh" in paths, f"{evt}.paths missing hash script"
    assert not any(p.endswith(".tsx") or p == "nsh/workbench/**" for p in paths), (
        f"{evt}.paths would trigger on pure TSX edits: {paths}"
    )

nsh_cfg = json.loads(nsh_json_path.read_text(encoding="utf-8"))
ext_deps = sorted(
    f"nsh/workbench/{v['path']}"
    for v in nsh_cfg["dependencies"].values()
    if isinstance(v, dict) and "path" in v
)
assert len(ext_deps) == 9, f"expected 9 ext/* deps in nsh.json, got {len(ext_deps)}: {ext_deps}"

job = wf["jobs"]["build-gpui-host"]
steps = job["steps"]
wf_text = wf_path.read_text(encoding="utf-8")
assert "nsh package --target gpui" not in wf_text, "workflow still contains invalid 'nsh package --target gpui'"
assert "nsh_gpui_host_hash.sh" in wf_text, "workflow must delegate lock hash to nsh_gpui_host_hash.sh"

cache_step = next(s for s in steps if s.get("uses", "").startswith("Swatinem/rust-cache"))
ws_lines = [line.strip() for line in cache_step["with"]["workspaces"].splitlines() if line.strip()]
for dep in ext_deps:
    assert dep in ws_lines, f"rust-cache workspaces missing {dep}"
assert "refs/heads/main" in str(cache_step["with"].get("save-if", "")), "rust-cache save-if must restrict to main"

print(f"YAML & parity OK ({len(ext_deps)} ext/* deps, {len(steps)} steps)")
PY
pass "workflow YAML, 9 ext/* workspaces, main-only save-if, no invalid nsh package --target gpui"

echo "==> 3. Lock Hash determinism, config inclusion & target/TSX exclusion"
H1="$(bash "$HASH_SCRIPT")"
H2="$(bash "$HASH_SCRIPT")"
[[ "$H1" == "$H2" ]] || fail "hash not deterministic: $H1 != $H2"
[[ "$H1" =~ ^[0-9a-f]{16}$ ]] || fail "hash format invalid: $H1"
pass "deterministic 16-char hex lock hash: $H1"

MANIFEST="$(bash "$HASH_SCRIPT" --manifest)"
printf '%s\n' "$MANIFEST" | grep -F "  nsh/.cargo/config.toml" >/dev/null || fail "manifest missing nsh/.cargo/config.toml"
printf '%s\n' "$MANIFEST" | grep -F "  nsh/workbench/nsh.lock" >/dev/null || fail "manifest missing nsh/workbench/nsh.lock"
if printf '%s\n' "$MANIFEST" | grep -F "/target/" >/dev/null; then
  fail "manifest leaked target/ files"
fi
if printf '%s\n' "$MANIFEST" | grep -E '\.tsx$' >/dev/null; then
  fail "manifest leaked .tsx files"
fi
pass "manifest includes nsh/.cargo/config.toml & nsh.lock, excludes target/ and .tsx"

H_OTHER="$(bash "$HASH_SCRIPT" --nsh-version 0.11.1)"
[[ "$H_OTHER" != "$H1" ]] || fail "hash did not change when nsh version changed"
pass "hash sensitive to --nsh-version ($H1 vs $H_OTHER)"

echo "==> 4. Local cache install / verify / tamper-rejection roundtrip"
TMP_ROOT="$(mktemp -d "${TMPDIR:-/tmp}/nsh-gpui-cache-test.XXXXXX")"
trap 'rm -rf "$TMP_ROOT"' EXIT
export NSH_GPUI_HOST_CACHE_DIR="$TMP_ROOT/cache"

if bash "$CACHE_SCRIPT" status >/dev/null 2>&1; then
  fail "expected initial cache miss on empty cache dir"
fi
pass "initial cache miss detected cleanly"

# Pick a real arm64 Mach-O host binary if present on this machine, otherwise /bin/echo
SAMPLE_BIN=""
for cand in \
  "$WORKBENCH_DIR/target/debug/nsh-app-nsh-m3-ddf78f2c-gpui-host" \
  "$WORKBENCH_DIR/target/profiles/venire-gpui-host-slim" \
  "/bin/echo"
do
  if [[ -x "$cand" ]]; then
    SAMPLE_BIN="$cand"
    break
  fi
done
[[ -n "$SAMPLE_BIN" ]] || fail "no sample Mach-O binary available"

STAGE="$TMP_ROOT/stage"
mkdir -p "$STAGE"
cp "$SAMPLE_BIN" "$STAGE/nsh-app-test-gpui-host"
chmod 755 "$STAGE/nsh-app-test-gpui-host"
cat > "$STAGE/host-manifest.json" <<EOF
{"hash":"$H1","nsh_version":"0.12.0","arch":"arm64","binary_name":"nsh-app-test-gpui-host"}
EOF

ARCHIVE="$TMP_ROOT/venire-nsh-gpui-host-macos-arm64-${H1}.tar.gz"
tar -czf "$ARCHIVE" -C "$STAGE" .
if command -v shasum >/dev/null 2>&1; then
  shasum -a 256 "$ARCHIVE" > "${ARCHIVE}.sha256"
else
  sha256sum "$ARCHIVE" > "${ARCHIVE}.sha256"
fi

# Tampered checksum must be rejected
printf '0000000000000000000000000000000000000000000000000000000000000000  %s\n' "$ARCHIVE" > "${ARCHIVE}.bad.sha256"
if bash "$CACHE_SCRIPT" install --archive "$ARCHIVE" --checksum "${ARCHIVE}.bad.sha256" >/dev/null 2>&1; then
  fail "tampered checksum was not rejected"
fi
pass "tampered .sha256 rejected cleanly"

# Valid install + status + verify + path
bash "$CACHE_SCRIPT" install --archive "$ARCHIVE" --checksum "${ARCHIVE}.sha256" --source "selftest:$SAMPLE_BIN"
pass "valid archive installed into Lock Hash cache (sample: $(basename "$SAMPLE_BIN"))"

bash "$CACHE_SCRIPT" status
pass "cache status reports CACHE HIT"

bash "$CACHE_SCRIPT" verify
pass "cache verify passes Mach-O, SHA-256, quarantine & Skwir dylib isolation checks"

CACHED_PATH="$(bash "$CACHE_SCRIPT" path)"
[[ -x "$CACHED_PATH" ]] || fail "cached path not executable: $CACHED_PATH"
pass "cached binary path resolved: $CACHED_PATH"

echo "==> 5. Skwir GPUI fallback guard, workflow isolation & run version-mismatch check"
TAB_VIEW="$WORKBENCH_DIR/WulfperlSkwirTabView.tsx"
grep -F "canMountSkwirNativeView(platform, true) && SkwirNative.available()" "$TAB_VIEW" >/dev/null \
  || fail "WulfperlSkwirTabView.tsx missing canMountSkwirNativeView short-circuit guard"
grep -F "libvenire_skwir_view.dylib" "$WORKFLOW_FILE" >/dev/null \
  || fail "nsh-gpui-host.yml missing libvenire_skwir_view.dylib isolation check"
pass "Skwir GPUI fallback short-circuit and CI dylib isolation verified"

# run must fail cleanly when local nsh CLI version mismatches target host version
if [[ -x "$REPO_ROOT/build/nsh/nsh-latest/bin/nsh" ]]; then
  LOCAL_NSH_VER="$("$REPO_ROOT/build/nsh/nsh-latest/bin/nsh" --version | awk '{print $2}')"
  if [[ "$LOCAL_NSH_VER" != "0.12.0" ]]; then
    if NSH_BIN="$REPO_ROOT/build/nsh/nsh-latest/bin/nsh" bash "$CACHE_SCRIPT" run >/tmp/nsh89_run_check.err 2>&1; then
      fail "expected run to reject nsh version mismatch ($LOCAL_NSH_VER vs 0.12.0)"
    fi
    grep -F "does not match target host version" /tmp/nsh89_run_check.err >/dev/null \
      || fail "unexpected mismatch error output: $(cat /tmp/nsh89_run_check.err)"
    rm -f /tmp/nsh89_run_check.err
    pass "cmd_run rejects nsh CLI version mismatch ($LOCAL_NSH_VER vs 0.12.0) cleanly"
  fi
fi

# run must fail cleanly on empty cache without spawning host
if NSH_GPUI_HOST_CACHE_DIR="$TMP_ROOT/empty-cache" bash "$CACHE_SCRIPT" run >/dev/null 2>&1; then
  fail "expected run to fail on empty cache dir"
fi
pass "cmd_run fails cleanly on cache miss"

echo "ALL NSH-89 SELF-TESTS PASSED (lock_hash=$H1)"
