#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
SRC="$(python3 "$ROOT/tools/skwir/prepare.py")"
TARGET_DIR="${SKWIR_TARGET_DIR:-/Volumes/BOX/rossi-target/venire-skwir-011}"
DIST_DIR="$ROOT/build/dist"
APP_NAME="Skwir.app"
APP_DIR="$DIST_DIR/$APP_NAME"
DMG_PATH="$DIST_DIR/Skwir-macOS.dmg"
STAGE_DIR="$(mktemp -d /tmp/skwir-dmg-stage.XXXXXX)"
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

PKGS=(-p skwir)
for w in "${WORKERS[@]}"; do
  PKGS+=(-p "$w")
done

echo "==> Prepared Skwir source: $SRC (v$VERSION)"
echo "==> Building standalone Release binary + workers -> $TARGET_DIR"
CARGO_TARGET_DIR="$TARGET_DIR" cargo build --release --locked \
  --manifest-path "$SRC/Cargo.toml" \
  "${PKGS[@]}"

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

echo "==> Writing Info.plist & localized bundle strings"
python3 "$SRC/tools/package/macos-plist.py" "$APP_DIR" "$VERSION"

echo "==> Ad-hoc code signing"
codesign --force --deep --sign - "$APP_DIR"
codesign --verify --deep --strict "$APP_DIR"

echo "==> Creating DMG at $DMG_PATH"
mkdir -p "$DIST_DIR"
cp -R "$APP_DIR" "$STAGE_DIR/$APP_NAME"
ln -s /Applications "$STAGE_DIR/Applications"
hdiutil create \
  -volname "Skwir" \
  -srcfolder "$STAGE_DIR" \
  -ov \
  -format UDZO \
  "$DMG_PATH"

echo "==> Done: $DMG_PATH"
ls -lh "$DMG_PATH"
