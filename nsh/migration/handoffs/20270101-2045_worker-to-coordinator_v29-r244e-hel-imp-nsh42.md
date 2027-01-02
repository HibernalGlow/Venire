# Handoff: V29-R244E-HEL-IMP-NSH42

- **From**: `worker` (`gemini-r244e`)
- **To**: `coordinator`
- **Task**: `NSH-42` — 移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area
- **Run Tag**: `V29-R244E-HEL-IMP-NSH42`
- **Date**: `2027-01-01`
- **Status**: **In Progress (Multi-file closure & 4-panel parity completed; NOT marked `VERIFIED` pending live same-state Android baseline & final test results)**

## 1. Environment & Preflight

- `df -h / /Users/glow`:
  - `/` (`disk3s1s1`): 460Gi total, 13Gi used, **24Gi avail** (35%)
  - `/System/Volumes/Data` (`disk3s5`): 460Gi total, 404Gi used, **24Gi avail** (95%)
- `/Users/glow/.local/zeron-cli/zeron status`:
  - `Engine: running (pid 69143)`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`: `nsh 0.11.1 (9b9260c)`

## 2. Code Changes (Multi-File Closure)

1. **`core/venire_state_core/src/domain/mobile_adapt.rs`** (pure Rust Crux domain slice)
   - Added `resolve_startup_tab(session_tab, home_tab, archetype_home, visible_tabs, include_wulfperl, allowed_tabs) -> String` mirroring the exact priority chain (`session_tab -> home_tab -> archetype_home -> first_visible_tab -> "recommend"`), strictly rejecting `"wulfperl"` when `include_wulfperl == false`.
   - Added unit test `resolve_startup_tab_rejects_wulfperl_when_disabled`.

2. **`nsh/workbench/src/freyaSharedStoreHelpers.ts`**
   - Updated `workspaceAllowsTab(ws, tabId, includeWulfperl = desktopWorkspaces())`: replaced unconditional `if (tabId === "wulfperl") return true;` with `if (tabId === "wulfperl") return Boolean(includeWulfperl);`.

3. **`nsh/workbench/src/freyaSharedStore.ts`**
   - Passed `includeWulfperl` through to `workspaceAllowsTab(...)` in `resolveDesktopDestinations` (`pushIfAllowed` and `defaultOrderedIds`) and `resolveMobileDockTabs`.
   - Updated `resolveStartupTab(ws = activeWorkspace(), session?, includeWulfperl = false)` so stale `"wulfperl"` sessions strictly fall back to `homeTabName` / `archetypeHome` / `"recommend"` when Skwir is disabled.

4. **`nsh/workbench/FreyaSharedStore.test.tsx`**
   - Added unit test `resolveStartupTab strictly rejects stale wulfperl session when includeWulfperl=false`.

## 3. Screenshots & 4-Panel Parity Composite

- **Flutter Mobile Baseline**: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-permissions.png` (`585×1209 RGBA`)
- **NSH Mobile Capture**: `nsh/migration/screenshots/r240m_hel_nsh42/nsh_mobile_permission_dark.png` (`1170×1952 RGBA`)
- **4-Panel Output**: `nsh/migration/screenshots/r244e_hel_imp_nsh42/parity_mobile_permissions_vs_authguide.png`
- **Command**:
  ```bash
  python3 nsh/migration/tools/compare_parity.py \
    nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-permissions.png \
    nsh/migration/screenshots/r240m_hel_nsh42/nsh_mobile_permission_dark.png \
    nsh/migration/screenshots/r244e_hel_imp_nsh42/parity_mobile_permissions_vs_authguide.png \
    "NSH-42 R244E: Flutter Mobile Permissions vs NSH Auth Guide"
  ```
- **Exit code**: `0`
- **Measured Metrics**: `MAE=24.21`, `Match(<=12)=50.2%`
- **Delta Analysis**: The Flutter baseline (`settings-permissions.png`, compact permissions settings list) and NSH capture (`nsh_mobile_permission_dark.png`, dark-mode 3-tab Freya Android Auth Guide dialog) are different themes and layouts (no Android-specific `_FreyaAndroidPermissionPrompt` dark screenshot exists in `flutter_latest/ptilo/mobile/`). Reported honestly as `50.2%` (NOT marked `VERIFIED`).

## 4. Verification Status & Remaining Gaps

- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test` exited `1` with:
  `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh`
- Earlier sandbox attempt against `/Users/glow/.nsh/bin/nsh` exited `126` (`Operation not permitted`) and `RUSTUP_HOME=/Users/glow/.rustup cargo test` exited `1` (`could not create home directory: '/Users/glow/.rustup': File exists (os error 17)`).
- Remaining host verification when device/toolchain permissions allow:
  - `cargo test --manifest-path core/venire_state_core/Cargo.toml --offline --lib domain::mobile_adapt` (`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`)
  - `/Users/glow/.nsh/bin/nsh test --target macos --offline FreyaSharedStore.test.tsx Nsh42ShellContract.test.tsx Nsh42SafeArea.test.tsx PredictiveBackShowcase.test.tsx BackendAuthState.test.tsx FreyaAuthMigration.test.tsx`
  - Same-theme/same-state Android `_FreyaAndroidPermissionPrompt` screenshot baseline for `Match(<=12) >= 95%`.

## 5. Untouched Hotspots

- Did NOT modify `nsh/workbench/App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, or `flutter/`.
- Did NOT run `git commit` or touch Telegram / Quill sessions.
