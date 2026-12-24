#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$(python3 "$ROOT/tools/skwir/prepare.py")"
TARGET_DIR="${SKWIR_TARGET_DIR:-/Volumes/BOX/rossi-target/venire-skwir-011}"
DIST_DIR="$ROOT/build/dist"
DISPLAY_NAME="Wulfperl"
BUNDLE_ID="org.venire.wulfperl"
APP_NAME="${DISPLAY_NAME}.app"
APP_DIR="$DIST_DIR/$APP_NAME"
DMG_PATH="$DIST_DIR/${DISPLAY_NAME}-macOS.dmg"
INSTALL_TO_APPS=0
SKIP_BUILD=0

for arg in "$@"; do
  case "$arg" in
    --install)
      INSTALL_TO_APPS=1
      ;;
    --skip-build)
      SKIP_BUILD=1
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--install] [--skip-build]" >&2
      exit 1
      ;;
  esac
done

STAGE_DIR="$(mktemp -d /tmp/wulfperl-dmg-stage.XXXXXX)"
trap 'rm -rf "$STAGE_DIR"' EXIT

VERSION="$(sed -nE 's/^version = "([^"]+)"/\1/p' "$SRC/Cargo.toml" | head -n 1)"
if [[ -z "$VERSION" ]]; then
  echo "Failed to read Skwir version from $SRC/Cargo.toml" >&2
  exit 1
fi

WORKERS=(
  skwir-archive-worker
  skwir-heif-worker
  skwir-pdf-worker
  skwir-djvu-worker
  skwir-model-worker
  skwir-git-worker
  skwir-math-worker
  skwir-module-worker
  skwir-tree-sitter-worker
  skwir-print-worker
)

if [[ "$SKIP_BUILD" -eq 0 ]]; then
  PKGS=(-p skwir)
  for w in "${WORKERS[@]}"; do
    PKGS+=(-p "$w")
  done

  echo "==> Prepared $DISPLAY_NAME source: $SRC (v$VERSION)"
  echo "==> Building standalone Release binary + workers -> $TARGET_DIR"
  CARGO_TARGET_DIR="$TARGET_DIR" cargo build --release --locked \
    --manifest-path "$SRC/Cargo.toml" \
    "${PKGS[@]}"
else
  echo "==> Skipping cargo build (--skip-build); reusing binaries in $TARGET_DIR/release"
fi

BIN_DIR="$TARGET_DIR/release"
echo "==> Assembling $APP_DIR"
rm -rf "$APP_DIR" "$DMG_PATH"
mkdir -p "$APP_DIR/Contents/MacOS" "$APP_DIR/Contents/Resources"

cp "$BIN_DIR/skwir" "$APP_DIR/Contents/MacOS/skwir"
chmod +x "$APP_DIR/Contents/MacOS/skwir"

for w in "${WORKERS[@]}"; do
  if [[ -f "$BIN_DIR/$w" ]]; then
    cp "$BIN_DIR/$w" "$APP_DIR/Contents/MacOS/$w"
    chmod +x "$APP_DIR/Contents/MacOS/$w"
  fi
done

echo "==> Writing Info.plist & localized bundle strings ($DISPLAY_NAME / $BUNDLE_ID)"
python3 "$SRC/tools/package/macos-plist.py" "$APP_DIR" "$VERSION"
python3 - "$APP_DIR" "$DISPLAY_NAME" "$BUNDLE_ID" << 'PY'
from pathlib import Path
import plistlib
import sys

app = Path(sys.argv[1])
display_name = sys.argv[2]
bundle_id = sys.argv[3]
plist_path = app / "Contents" / "Info.plist"
info = plistlib.loads(plist_path.read_bytes())
info["CFBundleName"] = display_name
info["CFBundleDisplayName"] = display_name
info["CFBundleIdentifier"] = bundle_id
plist_path.write_bytes(plistlib.dumps(info))

for strings_path in sorted((app / "Contents" / "Resources").glob("*.lproj/InfoPlist.strings")):
    strings_path.write_text(
        f'CFBundleName = "{display_name}";\nCFBundleDisplayName = "{display_name}";\n',
        encoding="utf-8",
    )
PY

echo "==> Ad-hoc code signing"
codesign --force --deep --sign - "$APP_DIR"
codesign --verify --deep --strict "$APP_DIR"

echo "==> Creating DMG at $DMG_PATH"
mkdir -p "$DIST_DIR"
cp -R "$APP_DIR" "$STAGE_DIR/$APP_NAME"
ln -s /Applications "$STAGE_DIR/Applications"
hdiutil create \
  -volname "$DISPLAY_NAME" \
  -srcfolder "$STAGE_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

if [[ "$INSTALL_TO_APPS" -eq 1 ]]; then
  echo "==> Installing $APP_NAME to /Applications/$APP_NAME"
  rm -rf "/Applications/$APP_NAME"
  cp -R "$APP_DIR" "/Applications/$APP_NAME"
  codesign --verify --deep --strict "/Applications/$APP_NAME"
fi

echo "==> Done: $DMG_PATH"
ls -lh "$DMG_PATH"
