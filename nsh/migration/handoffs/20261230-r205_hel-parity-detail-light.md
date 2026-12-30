# R205 HEL: Detail Sidebar Dynamic Semantic Colors & Light 4-Panel

- **Date**: 2026-12-30
- **Task**: `V29-R205-HEL-PARITY-DETAIL-LIGHT`
- **Status**: DONE (Light 4-Panels generated + Light semantic refinements applied; macOS live recapture blocked by sandbox dev-server permission)

## Light 4-Panel & Baseline Metrics (pre-edit captures)
Baseline: `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_light.png` (780×1654)
- `group_detail_shell_real/compare/detail_docked_light_4panel.png` (3180×1710): **MAE=27.50 | Match(<=12px)=61.2%**
- `group_detail_shell_real/compare/detail_center_light_4panel.png` (3180×1710): **MAE=49.89 | Match(<=12px)=51.2%**
- RGB spot-check:
  - Flutter Light top/canvas bg `#F9FAEF`, card `#E7E9DE`, active chip `#C9EEA7`
  - NSH Light docked/floating top bar `#F3F5EB`, panel bg `#EDEFE5`, canvas `#F3F5ED`
- Note: high MAE delta is largely driven by comparing mobile card baseline (780×1654) against full desktop host canvas (2560×1600) plus artwork placeholder.

## Code Changes
1. `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx` (439 lines, <=1000)
   - Docked & floating Light-mode container `backgroundColor`: `isDark() ? c().surfaceContainerLow : c().surface`.
   - Light-mode switcher bar background `c().surfaceContainerLow` with tighter horizontal padding (`12` docked).
   - Strengthened Light-mode `outlineVariant` border alphas (`0.72` docked, `0.78` floating, `0.62` header divider); Dark mode values unchanged.
2. `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModeSwitcher.tsx` (249 lines, <=1000)
   - Refined TabPill spacing (`columnGap: 6, rowGap: 6`, compact `paddingHorizontal: 9`, regular `12`, `iconOnly` `paddingVertical: 5`) and added `borderCurve: "continuous"`.
   - Inactive Light-mode pill: `c().surfaceContainerHighest` background, `c().onSurface` text, `outlineVariant` alpha `0.86`.
   - Active Light-mode pill: `c().primary` border alpha raised to `0.78`; Dark mode unchanged.

## Compliance & Checks
- `PtiloDetailSidebarTabsAndOrder.tsx` (615 lines) untouched; `whiteSpace` fix preserved (0 matches).
- Forbidden API grep (`numberOfLines`, `accessibilityRole`, `errorContainer`, `outline`, `key=`, `whiteSpace`, `Each`, `Pressable`, `ScrollView`, `onCleanup`): **CLEAN**.
- Zero edits to `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`, or `nsh.json` (zero-dep shim preserved).
- No `cargo` run, no `nsh/workbench/target` touched.

## Host Recapture Command (sandbox blocked dev server bind: `Operation not permitted`)
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_detail_shell_real
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx
```
Then re-run `nsh/migration/tools/compare_parity.py` on `nsh/detail_host_light.png` & `nsh/detail_host_light_floating.png` to refresh the two Light 4-Panel PNGs.
