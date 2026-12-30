#!/usr/bin/env bash
# The local Task and CI use the same fail-closed persistence gate.
set -euo pipefail
root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
work=$(mktemp -d "${TMPDIR:-/tmp}/ptilo-persistence.XXXXXX")
trap 'rm -rf -- "$work"' EXIT
# A caller can supply the SDK launcher, e.g. `mise exec flutter@main -- flutter`.
flutter_cmd=("$@")
if (($# == 0)); then
  flutter_cmd=(flutter)
fi

run_flutter_suite() {
  local directory=$1
  shift
  (
    cd -- "$root/$directory"
    "${flutter_cmd[@]}" test --no-pub -j 1 --fail-fast --reporter expanded \
      --file-reporter "json:$work/flutter-results.json" "$@"
  )
  # test can exit 0 when tests have been skipped. The gate requires at least
  # one real pass from every named file and no skipped tests.
  python3 - "$work/flutter-results.json" "$root/$directory" "$@" <<'PY'
import json
from collections import Counter
from pathlib import Path
import sys

report, directory, *files = sys.argv[1:]
expected = {(Path(directory) / file).resolve() for file in files}
suites = {}
test_suites = {}
passed = Counter()
success = False
with open(report, encoding="utf-8") as events:
    for line in events:
        event = json.loads(line)
        kind = event["type"]
        if kind == "suite":
            suite = event["suite"]
            suites[suite["id"]] = (Path(directory) / suite["path"]).resolve()
        elif kind == "testStart":
            test = event["test"]
            test_suites[test["id"]] = test["suiteID"]
        elif kind == "testDone" and not event["hidden"]:
            if event["skipped"] or event["result"] != "success":
                raise SystemExit("Persistence gate: a required test did not pass.")
            passed[suites[test_suites[event["testID"]]]] += 1
        elif kind == "done":
            success = event["success"] is True
missing = expected.difference(passed)
if not success or missing:
    raise SystemExit(f"Persistence gate: no passing result for {sorted(map(str, missing))}")
print(f"Persistence gate: {sum(passed.values())} tests passed without skips.")
PY
  rm -- "$work/flutter-results.json"
}

cd -- "$root"
"${flutter_cmd[@]}" pub get
run_flutter_suite vendor/ptilo/flutter \
  test/ui-platform-quality/ptilo_viewport_checkpoint_test.dart \
  test/core-behavior/ptilo_surface_retention_test.dart \
  test/workspace-navigation/ptilo_navigation_back_test.dart \
  test/discovery-search/ptilo_discover_refresh_test.dart \
  test/workspace-navigation/ptilo_review_workspace_regression_test.dart \
  test/workspace-navigation/ptilo_bubble_persistence_test.dart

export CARGO_TARGET_DIR=${CARGO_TARGET_DIR:-$root/nsh/workbench/target}
# Match the native build's serial default on the shared macFUSE cache.
if [[ "$CARGO_TARGET_DIR" == /Volumes/BOX/* ]]; then
  export CARGO_BUILD_JOBS=${CARGO_BUILD_JOBS:-1}
fi
manifest=vendor/ptilo/rust/Cargo.toml
rust_case=workspace_registry::tests::cmp_workspace_registry_full_lifecycle_works
cargo test --locked --manifest-path "$manifest" -p ptilo-engine --lib "$rust_case" \
  -- --exact --color never | tee "$work/rust-results.txt"
grep -Fx "test $rust_case ... ok" "$work/rust-results.txt"

cargo build --locked --manifest-path "$manifest" -p ptilo-uniffi --lib --release
case $(uname -s) in
  Darwin) library=libptilo_uniffi.dylib ;;
  Linux) library=libptilo_uniffi.so ;;
  *) echo 'Ptilo persistence gate requires macOS or Linux.' >&2; exit 1 ;;
esac
export PTILO_RUST_LIB="$CARGO_TARGET_DIR/release/$library"
export PTILO_RUST_DB_PATH="$work/checkpoints.db"
test -s "$PTILO_RUST_LIB"
run_flutter_suite bridges/ptilo_bridge test/ptilo_viewport_checkpoint_frb_test.dart
test -s "$PTILO_RUST_DB_PATH"
echo 'Ptilo persistence gate passed'
