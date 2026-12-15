# Tasks

## 1. Shared window material

- [ ] 1.1 Add a platform-aware window material API to `venire_window_chrome` using the existing `window_manager` effect API; test disabled, supported, unsupported, and exception fallback behavior with an injectable window seam.
- [ ] 1.2 Add startup material preference handling to the existing Ptilo window chrome path; verify absent settings resolve to disabled and saved settings are applied at launch.

## 2. Sidebar appearance and setting

- [ ] 2.1 Add optional material translucency to `VenireSidebar`; test opaque default and theme-colored translucent rail when enabled, with overlays unchanged.
- [ ] 2.2 Add the optional material switch to the existing Ptilo desktop sidebar customization UI, persist via Ptilo settings and localize `zh_CN`/`en_US`; verify toggle persistence and immediate window update.

## 3. Integration verification

- [ ] 3.1 Verify the desktop sidebar behavior with focused package and Ptilo tests, run formatting and OpenSpec strict validation, and record the remaining native visual checks as Unknown/Needs Verification unless a desktop screenshot comparison is captured.
