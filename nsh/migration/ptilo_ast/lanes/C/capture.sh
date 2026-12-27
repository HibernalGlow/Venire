#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p screenshots
tmp="capture-$$.test.tsx"
trap 'rm -f "$tmp"' EXIT
cp capture_runner.tsx "$tmp"
nsh test --offline --target macos --headless "$tmp"
