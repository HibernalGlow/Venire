# R207 HEL: Detail Sidebar Center Light High-MAE Fix

- **Date**: 2026-12-30
- **Task**: `V29-R207-HEL-DETAIL-CENTER-MAE`
- **Status**: DONE (code edits verified; macOS live screenshot blocked by sandbox dev-server `Operation not permitted`)
- **Baseline**: `20261230-r205_hel-parity-detail-light.md` (`detail_center_light_4panel.png`: MAE=49.89 | Match=51.2%; docked: MAE=27.50 | Match=61.2%)

## Code Changes
1. `nsh/workbench/src/DesktopDetailSidebarHost.tsx` (483 lines, <=1000)
   - Imported `DETAIL_CENTER_HORIZONTAL_INSET` and `DETAIL_CENTER_VERTICAL_INSET` from `PtiloDetailSidebarModes`.
   - Floating backdrop scrim (`desktop_detail_sidebar_floating_backdrop`): switched from `detailHexAlpha(c().surfaceContainerLowest, metrics().scrimOpacity)` (washed-out white in Light mode) to `detailHexAlpha(c().scrim, metrics().scrimOpacity)` matching `PtiloDetailSidebarModes`.
   - Added symmetric `paddingHorizontal: DETAIL_CENTER_HORIZONTAL_INSET` and `paddingVertical: DETAIL_CENTER_VERTICAL_INSET` on `floatingCenter` backdrop so right/left margins remain balanced.
   - Panel container `backgroundColor`: `dark ? c().surfaceContainerLow : c().surface`.
   - Panel container `borderColor`: `detailHexAlpha(c().outlineVariant, isFloating() ? (dark ? 0.48 : 0.78) : dark ? 0.44 : 0.72)` (keeps docked R205 Light/Dark values intact).
   - Added two-layer `boxShadow` on floating panels using `c().scrim` (`0 12px 32px`, `0 2px 8px`; Dark `0.42/0.24`, Light `0.16/0.08`).
2. `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` (460 lines, <=1000)
   - Imported `DETAIL_CENTER_HORIZONTAL_INSET`.
   - Floating panel (`floatingCenter` / `fullFloating`): added matching two-layer `boxShadow` using `c().scrim` (disabled for phone `floatingCenter`).
   - Added explicit `right: Math.max(DETAIL_CENTER_HORIZONTAL_INSET, metrics().left)` guard on non-phone `floatingCenter` panel.
   - Docked slot (`renderDockedSlot`) untouched; R205 semantic colors preserved.

## Compliance & Checks
- Forbidden API grep (`numberOfLines`, `accessibilityRole`, `errorContainer`, `key=`, `whiteSpace`, `Each`, `Pressable`, `ScrollView`, `onCleanup`, `outline:`): **FORBIDDEN_API_CLEAN**.
- Untouched: `PtiloDetailSidebarTabsAndOrder.tsx`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`, `nsh.json`.
- Zero `cargo` invocations; `nsh/workbench/target` untouched.

## Host Recapture Command
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_detail_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx
```
Then re-run `nsh/migration/tools/compare_parity.py` on `nsh/detail_host_light_floating.png` and `nsh/detail_host_light.png` to verify Center Light MAE convergence and docked Light non-regression.
