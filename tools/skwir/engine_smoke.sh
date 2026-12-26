#!/bin/bash
# Pass the signed library. Run outside the app workspace to avoid unrelated
# native asset hooks. Both modes use the actual production Dart and Swift.
set -euo pipefail
lib="$(realpath "${1:?pass libvenire_skwir_view.dylib}")"
cd "$(dirname "$0")/../.."
runner=flutter/apps/unified/macos/Runner
sdk="${FLUTTER_ROOT:-$(dirname "$(dirname "$(realpath "$(command -v flutter)")")")}/bin/cache/artifacts/engine/darwin-x64/FlutterMacOS.xcframework/macos-arm64_x86_64"
mkdir -p build/skwir
work="$PWD/build/skwir/engine-test"
app="$work/FlutterSmoke.app/Contents"
mkdir -p "$work/lib/src" "$app/MacOS" "$app/Frameworks" "$app/Resources"
cat "$runner/SkwirFactory.swift" tools/skwir/ProbeWindow.swift tools/skwir/EngineSmoke.swift > "$work/main.swift"
swiftc -module-cache-path "$(mktemp -d "$PWD/build/skwir/engine-cache.XXXXXXXX")" -F "$sdk" -framework FlutterMacOS \
  -Xlinker -rpath -Xlinker "$sdk" "$runner/AppleRenderTarget.swift" "$work/main.swift" \
  -o "$app/MacOS/probe"
cp "$lib" "$app/Frameworks/libvenire_skwir_view.dylib"
cat > "$app/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict><key>CFBundleExecutable</key><string>probe</string><key>CFBundleIdentifier</key><string>dev.venire.smoke</string><key>CFBundlePackageType</key><string>APPL</string></dict></plist>
PLIST
cp tools/skwir/engine_smoke.dart "$work/lib/main.dart"
cp flutter/modules/module_rossi/lib/src/skwir_file_view.dart "$work/lib/src/"
cd "$work"
cat > pubspec.yaml <<'YAML'
name: module_rossi
environment:
  sdk: ^3.13.0
dependencies:
  flutter:
    sdk: flutter
  flutter_gpui_host:
    path: ../../../flutter/packages/flutter_gpui_host
  material_ui: ^1.11.1
flutter:
  uses-material-design: true
YAML
flutter pub get --offline
ln -sfn "$work/build/flutter_assets" "$app/Resources/flutter_assets"
run_probe() {
  HOME="$FREYA_HOME" CFFIXED_USER_HOME="$FREYA_HOME" \
    XDG_CONFIG_HOME="$FREYA_HOME/config" XDG_CACHE_HOME="$FREYA_HOME/cache" \
    XDG_DATA_HOME="$FREYA_HOME/data" SKWIR_SKIP_SHELL_ENV=1 "$app/MacOS/probe" "$@"
}
for mode in texture direct; do
  echo "Testing $mode"
  args=(--no-pub)
  if [[ "$mode" == direct ]]; then args+=(--dart-define=VENIRE_SKWIR_DIRECT=true); fi
  flutter build bundle --debug --target-platform=darwin "${args[@]}"
  export FREYA_HOME="$(mktemp -d "$work/home.XXXXXXXX")"
  mkdir -p "$FREYA_HOME/books" "$FREYA_HOME/Library/Caches"
  run_probe "--$mode"
done
if [[ "${2:-}" == "--exit-live" ]]; then
  run_probe --direct --exit-live
fi
