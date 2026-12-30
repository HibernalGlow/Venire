#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p screenshots
tmp="capture-$$.test.tsx"
trap 'rm -f "$tmp"' EXIT
cp capture_runner.tsx "$tmp"
REPO_ROOT="$(git rev-parse --show-toplevel)"
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$REPO_ROOT/nsh/workbench/target}"
RUSTFLAGS='' CARGO_ENCODED_RUSTFLAGS='' nsh test --offline --target macos --headless "$tmp"
