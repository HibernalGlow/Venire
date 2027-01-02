# Sourced by embed_macos.sh with architecture-specific libs and workers.
embed_binary() {
  local output="$1"
  shift
  mkdir -p "$(dirname "$output")"
  xcrun lipo -create "$@" -output "$output"
  chmod +x "$output"
  if [[ "$output" == *.dylib ]]; then
    xcrun install_name_tool -id "@rpath/$(basename "$output")" "$output"
    if [[ "${SKWIR_STRIP_DYLIB:-1}" != "0" ]]; then
      xcrun strip -x "$output"
    fi
  fi
  if [[ "${CODE_SIGNING_ALLOWED:-YES}" != NO ]]; then
    codesign --force --sign "${EXPANDED_CODE_SIGN_IDENTITY:--}" "$output"
  fi
}
embed_binary "$TARGET_BUILD_DIR/$FRAMEWORKS_FOLDER_PATH/libvenire_skwir_view.dylib" "${libs[@]}"
embed_binary "$TARGET_BUILD_DIR/$EXECUTABLE_FOLDER_PATH/skwir-archive-worker" "${workers[@]}"
embed_binary "$TARGET_BUILD_DIR/$EXECUTABLE_FOLDER_PATH/skwir-heif-worker" "${heif_workers[@]}"
# Remove legacy worker copy from Frameworks/ left over by older builds.
rm -f "$TARGET_BUILD_DIR/$FRAMEWORKS_FOLDER_PATH/skwir-archive-worker"

licenses="$TARGET_BUILD_DIR/$UNLOCALIZED_RESOURCES_FOLDER_PATH/licenses/skwir"
mkdir -p "$licenses"
cp "$src/LICENSE" "$src/vendor/zed/LICENSE-APACHE" \
  "$src/tools/package/notices/macos/skwir/THIRD-PARTY-NOTICES" "$licenses/"
cp "$src/crates/ptilo-dictionary/LICENSE" "$licenses/LICENSE-ptilo-dictionary"
