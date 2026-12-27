#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out
export PTILO_CAPTURE="$PWD/out"
fonts=(/System/Library/AssetsV2/com_apple_MobileAsset_Font*/**/AssetData/PingFang.ttc)
export PINGFANG="${PINGFANG:-${fonts[0]}}"
export MATERIAL_ICONS="${MATERIAL_ICONS:-$(dirname "$(realpath "$(command -v flutter)")")/cache/artifacts/material_fonts/MaterialIcons-Regular.otf}"
test -f "$PINGFANG" && test -f "$MATERIAL_ICONS" || { echo 'Set PINGFANG and MATERIAL_ICONS to local font paths.' >&2; exit 1; }
cd ../../../vendor/ptilo/flutter
flutter test --no-pub -r expanded "$PTILO_CAPTURE/../flutter_reference_test.dart"
