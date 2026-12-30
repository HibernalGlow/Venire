# V29-R200-HEL-SHIM-DISCOVER Handoff

- **Status**: Harness ready (zero-dependency `resolve.alias` shim); macOS PNG capture **blocked by sandbox GUI/XPC**
- **Harness dir**: `nsh/migration/screenshots/group_discover_shell_real/`
- **Entry & Test**: `App.tsx` (1 line), `DiscoverShellRealParity.tsx` (375 lines), `DiscoverShellRealParity.test.tsx` (22 lines)
- **Shim config**: `nsh.json` (13 lines, zero `dependencies`, aliases `nsh-m3`, `nsh-m3/icons/rounded`, `venire-ptilo-native`), `nsh.lock` (copied empty v2 lock)
- **Reused template**: `group_settings_shell_real/{nsh-m3.shim.tsx,nsh-m3-icons.shim.ts,venire-ptilo-native.mock.ts}`
  - Added `EXPLORE`, `PERSON`, `SCHEDULE` to `nsh-m3-icons.shim.ts` (33 lines)
  - Added `MenuDivider` and expanded `Icon` `glyphMap` in `nsh-m3.shim.tsx` (529 lines)
  - Copied `art_0.jpg`–`art_5.jpg` from `group_page_discover/assets/` into `assets/`
- **Mounted page**: Real `PtiloDiscoverPage` with `themePreset="ptiloSage"`, `viewportWidth={() => 1280}`, sample hot/monthly/latest artworks, trending tags, spotlight articles, Shaft artists, and hidden `toggle-theme` control
- **Test output**:
  - `nsh test --target macos --offline` (sandboxed): failed (`cannot start a dev server: Operation not permitted`)
  - `nsh test --target macos --offline` (`RequiresNetworkAccess: true`): timed out after 60s (`nsh-macos-host`: `IORegisterForSystemPower failed`, `Connection Invalid error for service com.apple.hiservices-xpcservice`)
  - `zeron status`: engine running (`pid 695`, `IPC: listening on 127.0.0.1:27654`), but `zeron tool` failed (`ZERON_RUN_FILE` missing)
  - `paseo` fallback: `DAEMON_NOT_RUNNING` on `127.0.0.1:6767`
- **Next step (unsandboxed macOS terminal)**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png \
    nsh/discover_shell_dark.png compare/discover_shell_dark_4panel.png "PtiloDiscoverPage Dark"
  ```
- **Constraints check**:
  - No `cargo` run; did not touch `nsh/workbench/target`
  - All files well under line limits (`App.tsx` 1 line, max file 529 lines)
  - Did not touch `vendor/`, `venire_swimlane`, `venire_telegram_ui`, `appStartupCache.ts`, `appFallbackData.ts`, `appBackendController.ts`, `expressive_theme.tsx`, `PtiloMeContentWidgets.tsx`, `done_queue.jsonl`, `theme.json`, `venire-ui/src/index.ts`, or `ledger/`
