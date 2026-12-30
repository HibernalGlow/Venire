# V29-R192-NEON-REC-PARITY Handoff Receipt

- **Date**: 2026-12-30
- **Task**: `V29-R192-NEON-REC-PARITY` — Ptilo Recommend Page 1:1 Flutter Parity + Real-Component macOS Harness
- **Runner**: Zeron CLI (`glow-air`, `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1`)

## 1. Production File Refinements (Only Permitted Files Touched)
- `nsh/workbench/pages/PtiloRecommendPage.tsx` (530 lines):
  - Aligned horizontal padding (`isCompact() ? 14 : 20`), top padding (`isCompact() ? 40 : 10`), and vertical gap (`12`) with `ptilo_recommend_view.dart`.
  - Removed extraneous `0.5px` border around `<RecommendRankingStrip>` so the 24px `surfaceContainerLow` strip is borderless like Flutter `tab-recommend.png`.
  - Fixed live `infoStyle` switching (`infoStyle={infoStyle()}` instead of locking to `props.store.cardInfoStyle()`).
- `nsh/workbench/pages/ptilo_recommend_page_sections.tsx` (575 lines):
  - Fixed NSH API iron law: converted all 7 `<IconButton>` `accessibilityLabel` props in `RecommendHeaderBar` to `() => string`.
  - Made segmented tabs (`✨` / `🏷️`) icon-only (`label=""`, `size={36}`, `spacing={2}`) matching Flutter desktop/mobile baselines while preserving `RecommendShowcase.test.tsx` contracts.
  - Suppressed ready-state `预置数据`/`实时数据` header badge (shown only for `loading`/`error`).
  - Hid `filter` button on compact mobile so 2 tabs + 5 connected actions fit on one row matching `mobile/tab-recommend.png`.
- **Untouched forbidden files verified**: `ptilo_recommend_page_cards.tsx`, `ptilo_recommend_page_sections_parts.tsx`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `vendor/`, `done_queue.jsonl`.

## 2. Real-Component Harness & Test Execution
- **Dir**: `nsh/migration/screenshots/group_recommend_shell_real/` (mounts real exported `PtiloRecommendPage` + `RecommendHeaderBar` + `RecommendRankingStrip` + `RecommendMasonryGrid`; zero fake swatches; zero native deps in `nsh.json` to avoid `.describe.lock`).
- **Command**:
  `mkdir -p nsh compare && nsh test --target macos RecommendShellRealParity.test.tsx`
- **Result**: `exitCode: 0` — **2/2 passed** (`11.1s`, `11.5s` total via Zeron).

## 3. Screenshots & `compare_parity.py` Metrics
- `nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_desktop_dark.png` (`2880x1932`, 1440×966@2x)
- `nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_desktop_light.png` (`2880x1932`)
- `nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_desktop_density_popover.png` (`2880x1932`)
- `nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_mobile_dark.png` (`1170x1920`, 585×960@2x)
- `nsh/migration/screenshots/group_recommend_shell_real/nsh/recommend_mobile_light.png` (`1170x1920`)
- **Desktop Dark vs `flutter/desktop_content.png` (1802×1209)**:
  - `compare/recommend_desktop_dark_4panel.png` (`rc=0`) — **MAE = 56.10**, **Match(<=12px) = 27.1%** (improved from Pass 1 `64.06 / 24.2%`; zero right-edge clipping).
- **Mobile Dark vs `flutter/mobile_tab_recommend.png` (585×1209)**:
  - `compare/recommend_mobile_dark_4panel.png` (`rc=0`) — **MAE = 66.10**, **Match(<=12px) = 27.2%** (top 585×960 crop `compare/recommend_mobile_dark_960_4panel.png`: MAE = 94.63, Match = 22.1%).

## 4. Remaining Parity Notes
- Pixel MAE is dominated by masonry artwork aspect-ratio/crop offsets and `1440×966` vs `1802×1209` viewport scale; structural layout (top bar, borderless 24px ranking strip, 5-col desktop / 2-col mobile masonry, dark sage `#11140E`/`#1A1D16`) aligns with `flutter_latest/ptilo/{desktop,mobile}/tab-recommend.png`.
- Note: `nsh-m3.shim.tsx` light-mode button fill remains dark in harness-only light preview; production `nsh-m3` handles light theme tokens natively.
