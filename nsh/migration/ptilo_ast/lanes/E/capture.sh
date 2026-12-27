#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p screenshots
tmp="capture-$$.test.tsx"
trap 'rm -f "$tmp"' EXIT
cp capture_runner.tsx "$tmp"
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos --headless "$tmp"
