#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
TARGET_DIR="${SKWIR_TARGET_DIR:-/Volumes/BOX/rossi-target/venire-skwir-011}"
if [[ ! -d /Volumes/BOX && -z "${SKWIR_TARGET_DIR:-}" ]]; then
  TARGET_DIR="$ROOT/build/skwir/target"
fi
DIST_DIR="${SKWIR_DIST_DIR:-$ROOT/build/dist}"
DISPLAY_NAME="Wulfperl"
BUNDLE_ID="org.venire.wulfperl"
ICON_NAME="wulfperl"
ICON_SVG="${WULFPERL_ICON_SVG:-$ROOT/assets/branding/wulfperl/wulfperl-icon.svg}"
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

SRC="$(python3 "$ROOT/tools/skwir/prepare.py")"
source_version() {
  local commit tree
  commit="$(git -C "$SRC" rev-parse HEAD)" || return 1
  tree="$(SKWIR_SOURCE="$SRC" python3 "$ROOT/tools/skwir/prepare.py" --tree)" || return 1
  echo "$commit $tree"
}
VERSION_ID="$(source_version)"
BIN_DIR="$TARGET_DIR/release"
STAMP="$BIN_DIR/.wulfperl-source"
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
  rm -f "$STAMP"
  PKGS=(-p skwir)
  for w in "${WORKERS[@]}"; do
    PKGS+=(-p "$w")
  done

  echo "==> Prepared $DISPLAY_NAME source: $SRC (v$VERSION)"
  echo "==> Building standalone Release binary + workers -> $TARGET_DIR"
  CARGO_TARGET_DIR="$TARGET_DIR" cargo build --release --locked \
    --manifest-path "$SRC/Cargo.toml" \
    "${PKGS[@]}"
  [[ "$(source_version)" == "$VERSION_ID" ]] || {
    echo "Skwir changed during the build. Rebuild before packaging." >&2
    exit 1
  }
fi

# The embedded release can replace an individual worker in this Cargo target.
# A matching source ID alone does not guarantee that the binaries still match.
for binary in skwir "${WORKERS[@]}"; do
  [[ -x "$BIN_DIR/$binary" ]] || { echo "Missing $binary" >&2; exit 1; }
done
binary_hashes="$(cd "$BIN_DIR" && shasum -a 256 skwir "${WORKERS[@]}")"
printf '%s\n%s\n' "$VERSION_ID" "$binary_hashes" > "$STAGE_DIR/source"
if [[ "$SKIP_BUILD" -eq 1 ]]; then
  if ! cmp -s "$STAMP" "$STAGE_DIR/source"; then
    echo "No matching fork build. Run without --skip-build." >&2
    exit 1
  fi
  echo "==> Reusing verified binaries in $BIN_DIR"
else
  cp "$STAGE_DIR/source" "$STAMP"
fi
rm "$STAGE_DIR/source"

echo "==> Assembling $APP_DIR"
rm -rf "$APP_DIR" "$DMG_PATH"
mkdir -p "$APP_DIR/Contents/MacOS" "$APP_DIR/Contents/Resources"

licenses="$APP_DIR/Contents/Resources/licenses/skwir"
mkdir -p "$licenses"
cp "$SRC/LICENSE" "$SRC/vendor/zed/LICENSE-APACHE" \
  "$SRC/tools/package/notices/macos/skwir/THIRD-PARTY-NOTICES" "$licenses/"
cp "$SRC/crates/ptilo-dictionary/LICENSE" "$licenses/LICENSE-ptilo-dictionary"

cp "$BIN_DIR/skwir" "$APP_DIR/Contents/MacOS/skwir"
chmod +x "$APP_DIR/Contents/MacOS/skwir"

for w in "${WORKERS[@]}"; do
  cp "$BIN_DIR/$w" "$APP_DIR/Contents/MacOS/$w"
  chmod +x "$APP_DIR/Contents/MacOS/$w"
done

# Check the copied bytes before signing changes them.
(cd "$APP_DIR/Contents/MacOS" && shasum -a 256 -c - <<< "$binary_hashes")

[[ -f "$ICON_SVG" ]] || { echo "Missing icon SVG: $ICON_SVG" >&2; exit 1; }
command -v rsvg-convert >/dev/null || { echo "Missing rsvg-convert (required to build ${ICON_NAME}.icns)" >&2; exit 1; }

echo "==> Building ${ICON_NAME}.icns from $ICON_SVG"
mkdir -p "$STAGE_DIR/icon"
python3 - "$ICON_SVG" "$STAGE_DIR/icon/macos.svg" << 'PY'
import base64
from pathlib import Path
import sys

src = Path(sys.argv[1])
dst = Path(sys.argv[2])
data = base64.b64encode(src.read_bytes()).decode("ascii")
dst.write_text(
    f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <filter id="dock-shadow" x="-12%" y="-10%" width="124%" height="126%">
      <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.24"/>
    </filter>
    <clipPath id="squircle">
      <rect x="100" y="100" width="824" height="824" rx="185" ry="185"/>
    </clipPath>
  </defs>
  <rect x="100" y="100" width="824" height="824" rx="185" ry="185" fill="#F4F1EC" filter="url(#dock-shadow)"/>
  <image href="data:image/svg+xml;base64,{data}" x="100" y="100" width="824" height="824" clip-path="url(#squircle)"/>
  <rect x="100.75" y="100.75" width="822.5" height="822.5" rx="184.25" ry="184.25" fill="none" stroke="#000000" stroke-opacity="0.06" stroke-width="1.5"/>
</svg>
''',
    encoding="utf-8",
)
PY
for side in 16 32 64 128 256 512 1024; do
  rsvg-convert -w "$side" -h "$side" -o "$STAGE_DIR/icon/$side.png" "$STAGE_DIR/icon/macos.svg"
done
python3 - "$STAGE_DIR/icon" "$APP_DIR/Contents/Resources/${ICON_NAME}.icns" << 'PY'
from pathlib import Path
import struct
import sys

work = Path(sys.argv[1])
out = Path(sys.argv[2])
types = [
    ("icp4", 16), ("icp5", 32), ("icp6", 64),
    ("ic07", 128), ("ic08", 256), ("ic09", 512), ("ic10", 1024),
    ("ic11", 32), ("ic12", 64), ("ic13", 256), ("ic14", 512),
]
body = b"".join(
    kind.encode("ascii") + struct.pack(">I", 8 + len(png)) + png
    for kind, png in ((k, (work / f"{s}.png").read_bytes()) for k, s in types)
)
out.write_bytes(b"icns" + struct.pack(">I", 8 + len(body)) + body)
PY

echo "==> Writing Info.plist & localized bundle strings ($DISPLAY_NAME / $BUNDLE_ID)"
python3 "$SRC/tools/package/macos-plist.py" "$APP_DIR" "$VERSION"
python3 - "$APP_DIR" "$DISPLAY_NAME" "$BUNDLE_ID" "$ICON_NAME" << 'PY'
from pathlib import Path
import plistlib
import sys

app = Path(sys.argv[1])
display_name = sys.argv[2]
bundle_id = sys.argv[3]
icon_name = sys.argv[4]
plist_path = app / "Contents" / "Info.plist"
info = plistlib.loads(plist_path.read_bytes())
info["CFBundleName"] = display_name
info["CFBundleDisplayName"] = display_name
info["CFBundleIdentifier"] = bundle_id
info["CFBundleIconFile"] = icon_name
plist_path.write_bytes(plistlib.dumps(info))

for strings_path in sorted((app / "Contents" / "Resources").glob("*.lproj/InfoPlist.strings")):
    strings_path.write_text(
        f'CFBundleName = "{display_name}";\nCFBundleDisplayName = "{display_name}";\n',
        encoding="utf-8",
    )
PY

SIGN_IDENTITY="${WULFPERL_SIGN_IDENTITY:-${SKWIR_SIGN_IDENTITY:-}}"
SIGN_LABEL=""
SIGNED_VIA_INFISICAL=0
if [[ -z "$SIGN_IDENTITY" && "${WULFPERL_USE_INFISICAL:-auto}" != "0" ]]; then
  INFISICAL_HELPER="$ROOT/tools/skwir/macos_signing_from_infisical.sh"
  CAN_INFISICAL=0
  if [[ -n "${MACOS_CODESIGN_P12_B64:-}" && -n "${MACOS_CODESIGN_P12_PASSWORD:-}" && -n "${MACOS_CODESIGN_CERT_NAME:-}" ]]; then
    CAN_INFISICAL=1
  elif [[ -x "$INFISICAL_HELPER" ]] && command -v infisical >/dev/null 2>&1; then
    CAN_INFISICAL=1
  fi
  if [[ "$CAN_INFISICAL" -eq 1 ]]; then
    WORKER_PATHS=()
    for w in "${WORKERS[@]}"; do
      WORKER_PATHS+=("$APP_DIR/Contents/MacOS/$w")
    done
    if bash "$INFISICAL_HELPER" sign "$APP_DIR" "${WORKER_PATHS[@]}"; then
      SIGNED_VIA_INFISICAL=1
    elif [[ "${WULFPERL_USE_INFISICAL:-auto}" == "1" ]]; then
      echo "Infisical signing failed (WULFPERL_USE_INFISICAL=1)." >&2
      exit 1
    else
      echo "    (Warning: Infisical signing unavailable, falling back to local keychain / ad-hoc.)" >&2
    fi
  fi
fi

if [[ "$SIGNED_VIA_INFISICAL" -eq 0 ]]; then
  if [[ -z "$SIGN_IDENTITY" ]]; then
    SIGN_PICK="$(python3 - << 'PY'
import re
import subprocess

PRIORITY_EXACT = ("Venire Local Codesign", "Wulfperl Local Codesign")
PRIORITY_PREFIX = ("Developer ID Application:", "Apple Development:")

try:
    out = subprocess.check_output(
        ["security", "find-identity", "-v", "-p", "codesigning"],
        stderr=subprocess.DEVNULL,
        text=True,
    )
except (OSError, subprocess.CalledProcessError):
    out = ""

matches = re.findall(r'^\s*\d+\)\s+([0-9A-Fa-f]{40})\s+"([^"]+)"', out, re.M)
selected = None
for exact in PRIORITY_EXACT:
    for sha, name in matches:
        if name == exact:
            selected = (sha, name)
            break
    if selected:
        break
if not selected:
    for prefix in PRIORITY_PREFIX:
        for sha, name in matches:
            if name.startswith(prefix):
                selected = (sha, name)
                break
        if selected:
            break
if selected:
    print(f"{selected[0]}\t{selected[1]}")
PY
)"
    if [[ -n "$SIGN_PICK" ]]; then
      SIGN_IDENTITY="${SIGN_PICK%%$'\t'*}"
      SIGN_LABEL="${SIGN_PICK#*$'\t'}"
    else
      SIGN_IDENTITY="-"
    fi
  fi

  if [[ "$SIGN_IDENTITY" == "-" ]]; then
    echo "==> Ad-hoc code signing"
    echo "    (Hint: ad-hoc signing binds macOS folder permissions to cdhash, so rebuilds re-prompt."
    echo "     Run bash tools/skwir/macos_signing_from_infisical.sh trust once on this Mac.)"
    codesign --force --deep --sign - "$APP_DIR"
  else
    EFFECTIVE_LABEL="${SIGN_LABEL:-$SIGN_IDENTITY}"
    echo "==> Code signing with $EFFECTIVE_LABEL ($SIGN_IDENTITY)"
    SIGN_ARGS=(--force --sign "$SIGN_IDENTITY")
    if [[ "$EFFECTIVE_LABEL" != "Developer ID Application:"* ]]; then
      SIGN_ARGS+=(--timestamp=none)
    fi
    for w in "${WORKERS[@]}"; do
      codesign "${SIGN_ARGS[@]}" "$APP_DIR/Contents/MacOS/$w"
    done
    codesign "${SIGN_ARGS[@]}" "$APP_DIR"
  fi
  codesign --verify --deep --strict "$APP_DIR"
  codesign -d -r- "$APP_DIR" 2>&1 | sed -n 's/^designated => /==> Designated requirement: /p' || true
fi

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
