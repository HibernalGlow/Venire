# V29-R201-HEL-SHIM-LIBRARY Handoff

- **Status**: Harness ready (zero-dependency `resolve.alias` shim, bundling passed); macOS PNG capture **blocked by sandbox GUI/XPC**
- **Harness dir**: `nsh/migration/screenshots/group_library_shell_real/`
- **Entry & Test**: `App.tsx` (1 line), `LibraryShellRealParity.tsx` (41 lines), `LibraryShellRealParity.test.tsx` (22 lines)
- **Shim config**: `nsh.json` (13 lines, zero `dependencies`, aliases `nsh-m3`, `nsh-m3/icons/rounded`, `venire-ptilo-native`)
- **Reused template**: `group_settings_shell_real/{nsh-m3.shim.tsx,nsh-m3-icons.shim.ts,venire-ptilo-native.mock.ts}`
  - Added `EXPLORE`, `SCHEDULE`, `PERSON` to `nsh-m3-icons.shim.ts` (32 lines)
  - Added `CircularProgressIndicator`, `secondaryContainer`/`tertiaryContainer` theme tokens, and `leadingIcon`/`trailingIcon` passthrough in `nsh-m3.shim.tsx` (519 lines)
- **Mounted page**: Real `PtiloLibraryPage` (`packGridSlots` + `WorkspaceCardMetrics`) with `useFixtures={true}`, `isDark`, `viewportWidth={1280}`, `isCompact={false}`, `showStandaloneShell={true}`, `themePreset="ptiloSage"`, and hidden `toggle-theme` control
- **Test output**:
  - `nsh test --target macos --offline` (sandboxed, first run): caught missing `PERSON` export in `nsh-m3-icons.shim.ts` (fixed)
  - `nsh test --target macos --offline` (sandboxed, second run): failed (`cannot start a dev server: Operation not permitted`)
  - `nsh test --target macos --offline` (`RequiresNetworkAccess: true`): timed out after 60s (`nsh-macos-host`: `IORegisterForSystemPower failed`, `Connection Invalid error for service com.apple.hiservices-xpcservice`)
  - `zeron status`: engine running (`pid 695`, `IPC: listening on 127.0.0.1:27654`), but `zeron tool call run_command` failed (`ZERON_RUN_FILE` missing)
  - `paseo` fallback: `DAEMON_NOT_RUNNING` on `127.0.0.1:6767`
- **Next step (unsandboxed macOS terminal)**:
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
    nsh/library_shell_dark.png compare/library_shell_dark_4panel.png "PtiloLibraryPage Dark"
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-library.png \
    nsh/library_shell_light.png compare/library_shell_light_4panel.png "PtiloLibraryPage Light"
  ```
- **Constraints check**:
  - No `cargo` run; did not touch `nsh/workbench/target`
  - All files under line limits (`App.tsx` 1 line, max file 519 lines)
  - Did not touch `vendor/`, `venire_swimlane`, `venire_telegram_ui`, `appStartupCache.ts`, `appFallbackData.ts`, `appBackendController.ts`, `expressive_theme.tsx`, `PtiloMeContentWidgets.tsx`, `done_queue.jsonl`, `theme.json`, `venire-ui/src/index.ts`, or `ledger/`
