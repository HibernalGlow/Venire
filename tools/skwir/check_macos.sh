#!/bin/bash
# Windowless checks. Type-check both embedding probes without launching them.
set -euo pipefail
cd "$(dirname "$0")/../.."
runner=flutter/apps/unified/macos/Runner
sdk="${FLUTTER_ROOT:-$(dirname "$(dirname "$(realpath "$(command -v flutter)")")")}/bin/cache/artifacts/engine/darwin-x64/FlutterMacOS.xcframework/macos-arm64_x86_64"
mkdir -p build/skwir
work="$(mktemp -d "$PWD/build/skwir/check.XXXXXXXX")"
args=(-module-cache-path "$work/cache" "$runner/AppleRenderTarget.swift")
for probe in Smoke EngineSmoke; do
  cat "$runner/SkwirFactory.swift" tools/skwir/ProbeWindow.swift "tools/skwir/$probe.swift" > "$work/main.swift"
  swiftc -typecheck "${args[@]}" -F "$sdk" "$work/main.swift"
done
swiftc -typecheck "${args[@]}" -F "$sdk" "$runner"/GpuPresent*.swift "$runner/SkwirFactory.swift"
swiftc "${args[@]}" tools/skwir/FramePoolTests.swift -o "$work/pool"
"$work/pool"
