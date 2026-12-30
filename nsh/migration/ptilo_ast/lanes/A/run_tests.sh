#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
REPO_ROOT="$(git rev-parse --show-toplevel)"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$REPO_ROOT/nsh/workbench/target}"
tmp_db="$(mktemp /tmp/ptilo-lane-a-test-XXXXXX.db)"
trap 'rm -f "$tmp_db" "$tmp_db-wal" "$tmp_db-shm"' EXIT
export PTILO_RUST_DB_PATH="$tmp_db"
RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh check --offline
RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh build --offline
RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh test --offline --target macos --headless BaselineAudit.test.tsx
RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh test --offline --target macos --headless LaneA.test.tsx
