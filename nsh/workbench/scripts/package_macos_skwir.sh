#!/bin/bash
# Package Venire NSH macOS .app and embed Skwir native runtime binaries
# (`libvenire_skwir_view.dylib` in Contents/Frameworks, `skwir-archive-worker`
# in Contents/MacOS, and Skwir license notices in Contents/Resources/licenses/skwir).
set -euo pipefail

WORKBENCH_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REPO_ROOT="$(cd "$WORKBENCH_DIR/../.." && pwd)"

OUT_DIR="${OUT_DIR:-$WORKBENCH_DIR/.nsh/out-macos}"
SIGN_IDENTITY="${SIGN_IDENTITY:--}"
EMBED_ROOT="${SKWIR_EMBED_ROOT:-$REPO_ROOT/build/skwir/migration-local/embedded-pin/Contents}"
DYLIB_SRC="${VENIRE_SKWIR_DYLIB:-$EMBED_ROOT/Frameworks/libvenire_skwir_view.dylib}"
WORKER_SRC="${VENIRE_SKWIR_WORKER:-$EMBED_ROOT/MacOS/skwir-archive-worker}"
HEIF_SRC="${VENIRE_SKWIR_HEIF_WORKER:-$(dirname "$WORKER_SRC")/skwir-heif-worker}"
LICENSES_SRC="${SKWIR_LICENSES_DIR:-$EMBED_ROOT/Resources/licenses/skwir}"

if [[ ! -f "$DYLIB_SRC" ]]; then
  echo "error: missing libvenire_skwir_view.dylib at $DYLIB_SRC" >&2
  exit 1
fi
if [[ ! -f "$WORKER_SRC" ]]; then
  echo "error: missing skwir-archive-worker at $WORKER_SRC" >&2
  exit 1
fi

mkdir -p "$OUT_DIR"
echo "==> Packaging NSH macOS app to $OUT_DIR"
# Keep Cargo online so ort-sys (venire-reader super-resolution) can resolve
# its prebuilt ONNX Runtime instead of failing offline with link_error.
(
  cd "$WORKBENCH_DIR"
  nsh package --target macos -o "$OUT_DIR"
)

APP_PATH="$(find "$OUT_DIR" -maxdepth 1 -type d -name '*.app' | head -n 1)"
if [[ -z "$APP_PATH" || ! -d "$APP_PATH/Contents" ]]; then
  echo "error: no .app bundle produced under $OUT_DIR" >&2
  exit 1
fi

CONTENTS="$APP_PATH/Contents"
FRAMEWORKS="$CONTENTS/Frameworks"
MACOS_DIR="$CONTENTS/MacOS"
RESOURCES_DIR="$CONTENTS/Resources"
LICENSES_DST="$RESOURCES_DIR/licenses/skwir"
ICON_SRC="${NSH_MACOS_ICON:-$REPO_ROOT/nsh/branding/macos/nsh_icon.icns}"

mkdir -p "$FRAMEWORKS" "$MACOS_DIR" "$LICENSES_DST"

if [[ -f "$ICON_SRC" ]]; then
  echo "==> Embedding macOS app icon ($ICON_SRC) into Contents/Resources/nsh_icon.icns"
  cp -f "$ICON_SRC" "$RESOURCES_DIR/nsh_icon.icns"
  PLIST="$CONTENTS/Info.plist"
  if [[ -f "$PLIST" ]] && [[ -x /usr/libexec/PlistBuddy ]]; then
    if /usr/libexec/PlistBuddy -c "Print :CFBundleIconFile" "$PLIST" >/dev/null 2>&1; then
      /usr/libexec/PlistBuddy -c "Set :CFBundleIconFile nsh_icon.icns" "$PLIST"
    else
      /usr/libexec/PlistBuddy -c "Add :CFBundleIconFile string nsh_icon.icns" "$PLIST"
    fi
  fi
fi

echo "==> Embedding libvenire_skwir_view.dylib into Contents/Frameworks"
cp -f "$DYLIB_SRC" "$FRAMEWORKS/libvenire_skwir_view.dylib"
chmod 755 "$FRAMEWORKS/libvenire_skwir_view.dylib"
current_id="$(xcrun otool -D "$FRAMEWORKS/libvenire_skwir_view.dylib" | sed -n '2p' | tr -d '[:space:]')"
if [[ "$current_id" != "@rpath/libvenire_skwir_view.dylib" ]]; then
  xcrun install_name_tool -id "@rpath/libvenire_skwir_view.dylib" "$FRAMEWORKS/libvenire_skwir_view.dylib"
fi

echo "==> Embedding skwir-archive-worker into Contents/MacOS"
cp -f "$WORKER_SRC" "$MACOS_DIR/skwir-archive-worker"
chmod 755 "$MACOS_DIR/skwir-archive-worker"
rm -f "$FRAMEWORKS/skwir-archive-worker"

# Older embedded bundles contain only the archive worker. Keep those usable.
if [[ -x "$HEIF_SRC" ]]; then
  cp -f "$HEIF_SRC" "$MACOS_DIR/skwir-heif-worker"
  chmod 755 "$MACOS_DIR/skwir-heif-worker"
  codesign --force --sign "$SIGN_IDENTITY" "$MACOS_DIR/skwir-heif-worker"
else
  echo "warning: missing skwir-heif-worker, AVIF and HEIF previews may be unavailable" >&2
fi

if [[ -d "$LICENSES_SRC" ]]; then
  echo "==> Copying Skwir license notices into Contents/Resources/licenses/skwir"
  for notice in LICENSE LICENSE-APACHE LICENSE-ptilo-dictionary THIRD-PARTY-NOTICES; do
    if [[ -f "$LICENSES_SRC/$notice" ]]; then
      cp -f "$LICENSES_SRC/$notice" "$LICENSES_DST/$notice"
    fi
  done
fi

echo "==> Signing embedded binaries and app bundle (identity: $SIGN_IDENTITY)"
codesign --force --sign "$SIGN_IDENTITY" "$FRAMEWORKS/libvenire_skwir_view.dylib"
codesign --force --sign "$SIGN_IDENTITY" "$MACOS_DIR/skwir-archive-worker"
codesign --force --sign "$SIGN_IDENTITY" "$APP_PATH"

echo "==> Verifying bundle signature and Skwir ABI"
codesign --verify --deep --strict "$APP_PATH"
bash "$REPO_ROOT/tools/skwir/verify_macos.sh" "$CONTENTS"

echo "OK: $APP_PATH"
