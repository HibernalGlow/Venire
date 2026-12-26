#!/bin/bash
# Run once for each mode in a fresh process. Supply a built, signed dylib.
set -euo pipefail
cd "$(dirname "$0")/../.."
app="$PWD/build/SkwirSmoke.app/Contents"
runner=flutter/apps/unified/macos/Runner
sdk="${FLUTTER_ROOT:-$(dirname "$(dirname "$(realpath "$(command -v flutter)")")")}/bin/cache/artifacts/engine/darwin-x64/FlutterMacOS.xcframework/macos-arm64_x86_64"
mkdir -p build/skwir "$app/MacOS" "$app/Frameworks"
cat "$runner/SkwirFactory.swift" tools/skwir/ProbeWindow.swift tools/skwir/Smoke.swift > build/skwir/main.swift
swiftc -module-cache-path "$(mktemp -d "$PWD/build/skwir/native-cache.XXXXXXXX")" -F "$sdk" -framework FlutterMacOS \
  -Xlinker -rpath -Xlinker "$sdk" "$runner/AppleRenderTarget.swift" build/skwir/main.swift \
  -o "$app/MacOS/probe"
if [[ $# -eq 0 ]]; then exit 0; fi
cp "$1" "$app/Frameworks/libvenire_skwir_view.dylib"
for mode in --texture --direct; do
  export FREYA_HOME="$(mktemp -d "$PWD/build/skwir/smoke.XXXXXXXX")"
  mkdir -p "$FREYA_HOME/books"
  HOME="$FREYA_HOME" CFFIXED_USER_HOME="$FREYA_HOME" \
    XDG_CONFIG_HOME="$FREYA_HOME/config" XDG_CACHE_HOME="$FREYA_HOME/cache" \
    XDG_DATA_HOME="$FREYA_HOME/data" SKWIR_SKIP_SHELL_ENV=1 "$app/MacOS/probe" "$mode"
done
