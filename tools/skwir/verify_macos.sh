#!/bin/bash
# Verify packaging and the late-bound ABI without loading or launching the app.
set -euo pipefail
contents="${1:?expected app Contents directory}"
lib="$contents/Frameworks/libvenire_skwir_view.dylib"
worker="$contents/MacOS/skwir-archive-worker"
test -s "$lib"
test -x "$worker"
for notice in LICENSE LICENSE-APACHE LICENSE-ptilo-dictionary THIRD-PARTY-NOTICES; do
  test -s "$contents/Resources/licenses/skwir/$notice"
done
workers=("$worker")
if [[ -f "$contents/MacOS/skwir-heif-worker" ]]; then
  test -x "$contents/MacOS/skwir-heif-worker"
  workers+=("$contents/MacOS/skwir-heif-worker")
fi
for file in "$lib" "${workers[@]}"; do
  codesign --verify --strict --all-architectures "$file"
done
if [[ -f "$contents/Info.plist" ]]; then
  executable=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$contents/Info.plist")
  binary="$contents/MacOS/$executable"
else
  binary="$lib"
fi
for arch in $(xcrun lipo -archs "$binary"); do
  for helper in "${workers[@]}"; do
    xcrun lipo "$helper" -verify_arch "$arch"
  done
  xcrun otool -arch "$arch" -D "$lib" | grep -Fx '@rpath/libvenire_skwir_view.dylib'
  exports=$(xcrun nm -arch "$arch" -gjU "$lib")
  for symbol in bind command create drop frame next_target set_theme; do
    grep -Fxq "_venire_skwir_$symbol" <<< "$exports" || {
      echo "Missing Skwir export $symbol ($arch)" >&2
      exit 1
    }
  done
done
