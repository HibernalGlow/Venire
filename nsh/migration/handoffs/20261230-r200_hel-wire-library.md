# V29-R200-HEL-WIRE-LIBRARY 回执

- **日期**：2026-12-30
- **任务**：把 `nsh/workbench/src/flutter_parity/venire_widget_grid/grid_and_metrics.tsx` 真实排布（`packGridSlots`）、布局指标（`WorkspaceGridBand` / `resolveResponsiveBoardMetrics` / `WorkspaceCardMetrics`）与卡片高度覆盖（`heightOverride`）接入活 `PtiloLibraryPage.tsx`（纯文件改动，未跑 `nsh test` / `cargo`）。
- **状态**：DONE（文件接线完成）

## 改动文件与行数

- `nsh/workbench/pages/PtiloLibraryPage.tsx`（393 行，<= 600 行）
  - 从 `../src/flutter_parity/venire_widget_grid/grid_and_metrics` 引入 `WorkspaceGridBand`、`resolveResponsiveBoardMetrics`、`WorkspaceCardMetrics`。
  - 计算 `contentWidth`、`gridBand`、`boardMetrics`，透传 `boardMetrics` 给 `createLibraryPageViews`。
  - 使用 `<WorkspaceCardMetrics unitHeight={boardMetrics().cellHeight} collapsedHeight={44} crossAxisCount={boardMetrics().columns} band={gridBand()}>` 包裹页面主体。
  - 保留全部既有导出与交互行为。
- `nsh/workbench/pages/ptilo_library_page_views.tsx`（589 行）
  - 在 `LibraryPageViewsCtx` 中新增可选 `boardMetrics?: () => ResponsiveWidgetBoardMetrics` 并解构。
  - 将 `renderMasonryGrid` 的朴素轮询 `chunkMeIntoColumns` 替换为 `packGridSlots`，按 `boardMetrics().cellWidth` 与作品宽高比计算每卡高度并按最短列偏移排布，再将真实高度作为 `heightOverride` 传入 `LibraryArtworkCard`。
- `nsh/workbench/pages/ptilo_library_page_fixtures.tsx`（408 行）
  - 为 `LibraryArtworkCard` 增加可选 `heightOverride?: number | null` prop；合法正数时直接覆盖卡片高度，否则保持原有宽高比回退逻辑。

## 约束自检

- `PtiloLibraryPage.tsx` 393 行（<= 600 行）；改动文件均 <= 1000 行。
- 未新增硬编码 Hex、未新增禁用 NSH API（`Each`/`If`/`Pressable`/`ScrollView`/`onCleanup`/`numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`/`key`）。
- 零死按钮：现有按钮/Chip/IconButton 的 `onPress` 与 `disabled` 保护保持完整。
- 未触碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`PtiloMeContentWidgets.tsx`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。
- 未执行 `cargo`、`nsh/workbench/target` 操作或 `nsh test`。
