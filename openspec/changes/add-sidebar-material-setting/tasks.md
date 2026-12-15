# Tasks

## 1. Shared window material

- [x] 1.1 Add a small material-only Rust/FRB implementation under `venire_window_chrome`, extracting only the required macOS/Windows material operations from FlClash. Pass window identity through the existing `window_manager` API, target-gate native dependencies, record source commit/license, and verify generated bindings, the macOS arm64 native asset, and focused Rust/Flutter integration tests. Windows target compilation is intentionally not part of this validation.
- [x] 1.2 Add startup material preference handling to the existing Ptilo window chrome path; verify absent settings resolve to disabled and saved settings are applied at launch.

## 2. Sidebar appearance and setting

- [x] 2.1 Add optional material translucency to `VenireSidebar`; test opaque default and theme-colored translucent rail when enabled, with overlays unchanged.
- [x] 2.2 Add the optional material switch to the existing Ptilo desktop sidebar customization UI, persist via Ptilo settings and localize `zh_CN`/`en_US`; verify toggle persistence and immediate window update.

## 3. Integration verification

- [x] 3.1 Verify the desktop sidebar behavior with focused package and Ptilo tests, run formatting and OpenSpec strict validation, and record the remaining native visual checks as Unknown/Needs Verification unless a desktop screenshot comparison is captured.
