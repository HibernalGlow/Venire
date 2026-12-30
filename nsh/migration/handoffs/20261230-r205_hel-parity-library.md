# V29-R205-HEL-PARITY-LIBRARY Handoff

- **Date**: 2026-12-30
- **Status**: DONE（4-Panel 对比图已产出；5 列网格指标与筛选栏间距精修完成；新截图受沙箱 `dev server` 权限阻断，已附宿主机复跑命令）

## 1. 4-Panel 对比结果（精修前基线）

对照 Flutter 基线 `flutter_latest/ptilo/desktop/tab-library.png`（`1920x1209`）与现有 `group_library_shell_real/nsh/library_shell_{dark,light}.png`（`2560x1600`）：

- **Dark**: `MAE=58.78`, `Match(<=12)=23.6%` → `group_library_shell_real/compare/library_shell_dark_4panel.png`
- **Light**: `MAE=90.04`, `Match(<=12)=12.6%` → `group_library_shell_real/compare/library_shell_light_4panel.png`（以 Dark Flutter 基线对比，Light MAE 偏高属预期主题差异）

## 2. Top 差异诊断

1. **列数不一致（核心布局偏差）**：Flutter 桌面端为 **5 列**，`resolveMeGridColumns(1280 - 64, false)` 已返回 `5`，但 `resolveResponsiveBoardMetrics` 默认 `maxReasonableCols = 4`，将 NSH 卡片网格误截断为 **4 列**，导致全网格列边界与卡片高度整体错位。
2. **垂直节奏偏高约 41dp**：Flutter 网格顶边约 `y=29%`，NSH 约 `y=24%`（Header、镜像控制卡与筛选条纵向留白偏紧）。
3. **预期 Harness 差异（非回归）**：零依赖 `nsh-m3-icons.shim.ts` 图标占位（星形）及离线无远端作品图缓存导致色块占位。

## 3. 代码精修（零回退）

- `nsh/workbench/src/flutter_parity/venire_widget_grid/grid_and_metrics.tsx`（476 行）：为 `resolveResponsiveBoardMetrics` 新增可选 `maxColumns?: number | null`（未传时保持原有 `safeWidth < 680 ? 2 : 4` 默认，零破坏既有调用方）。
- `nsh/workbench/pages/PtiloLibraryPage.tsx`（400 行）：向 `resolveResponsiveBoardMetrics` 透传 `maxColumns: cols()` 以恢复桌面 **5 列**；调整 `minCellHeight: 188`、`maxCellHeight: 272`、`targetAspectRatio: 0.72`（compact 保持 `148/228`）。保留 `packGridSlots` / `WorkspaceCardMetrics` 与 `b433bd64` i18n 不回退。
- `nsh/workbench/pages/ptilo_library_page_views.tsx`（589 行）：桌面 Header 改为 `paddingTop: 10, paddingBottom: 8`；筛选 Chip 条改为 `marginTop: 6, marginBottom: 10, gap: 8`；5 列卡片高度区间调整为 `minH: 188, maxH: 340`（compact 保持 `148/320`）。
- `nsh/workbench/pages/ptilo_library_page_sections.tsx`（504 行）：镜像控制卡外距 `marginBottom: 10`（compact `6`），内距 `paddingVertical: 10, gap: 7`（compact `8 / 5`），全部 `tr()` 键未动。

## 4. 验证与宿主机复跑命令

- 沙箱内跑 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx` 返回：`cannot start a dev server: Operation not permitted (os error 1)`。
- 宿主机复跑与重出 4-panel：
  ```bash
  cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_library_shell_real
  CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline LibraryShellRealParity.test.tsx
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_dark.png compare/library_shell_dark_4panel.png "Library Shell Dark (Flutter vs NSH)"
  python3 /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
    ../flutter_latest/ptilo/desktop/tab-library.png nsh/library_shell_light.png compare/library_shell_light_4panel.png "Library Shell Light (Flutter vs NSH)"
  ```

## 5. 约束自检

- 未跑 `cargo`、未碰 `nsh/workbench/target`、`nsh.json` 零依赖 shim 未改。
- 未碰禁改路径：`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。
