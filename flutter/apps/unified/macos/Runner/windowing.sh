#!/bin/bash
# Mirror Flutter's build flag before AppKit creates the first view. Do not
# embed the other Dart defines in the application bundle.
set -euo pipefail
marker="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/VenireWindowing.flag"
IFS=, read -r -a defines <<< "${DART_DEFINES:-}"
for encoded in "${defines[@]}"; do
  value=$(printf '%s' "$encoded" | /usr/bin/base64 -D)
  if [[ "$value" == FLUTTER_ENABLED_FEATURE_FLAGS=* && ",${value#*=}," == *,windowing,* ]]; then
    touch "$marker"
    exit 0
  fi
done
rm -f "$marker"
