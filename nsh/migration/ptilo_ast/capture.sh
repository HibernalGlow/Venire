#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/ui"
mkdir -p ../out
capture="capture-$$.test.tsx"
trap 'rm -f "$capture"' EXIT
cp capture.tsx "$capture"
nsh test --offline --target macos --headless "$capture"
