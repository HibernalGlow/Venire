# 20261230-r193_hel-wire-search-board

## 状态
- **已完成活 UI 接线落盘**（4 个文件改动；`nsh test` 因沙箱拦截 `Operation not permitted` 如实记录未执行，无空等）。

## 范围核查
- `nsh/packages/venire-ui/src/components/search_workspace/`：已核查 `index.ts`、`search_filter_helpers.ts`、`search_filter_helpers.test.ts`、`PtiloSearchSmartRouter.ts`。
- `nsh/workbench/src/flutter_parity/venire_search/`：目录不存在（`No such file or directory`），相关搜索活入口为 `nsh/workbench/PtiloSearchBoardView.tsx` 及其子模块 `nsh/workbench/src/PtiloSearchBoardSections.tsx`、`nsh/workbench/search/SearchFilterDialog.tsx`、`nsh/workbench/search/SearchResultsPane.tsx`。

## 改动清单
1. **`nsh/workbench/search/SearchResultsPane.tsx`** (457 行)
   - 修复违规色令牌：错误态 `<Shape>` `containerColor` 从 `"errorContainer"` 替换为 `"tertiaryContainer"`。
   - 接入 `buildEmptySearchGuidance`（来自 `search_workspace/search_filter_helpers.ts`）：当 `activeFilterCount > 0` 时展示动态空态标题/副标题及「重置筛选」按钮（`accessibilityLabel="一键重置全部筛选条件"`）；`activeFilterCount` 为 0 或未传时保持原有文案，兼容既有 `SearchResultsPane.test.tsx` 断言。
   - 新增可选 props：`activeFilterCount?: number`、`onResetFilters?: () => void`。
2. **`nsh/workbench/src/PtiloSearchBoardSections.tsx`** (547 行)
   - 接入 `resolvePtiloSmartSuggestions`（来自 `search_workspace/PtiloSearchSmartRouter.ts`）：在主 `<SearchBar>` 下方实时渲染 ID / URL / `#tag` 智能建议 `Chip`，点击直接触发 `onRunSearch(sug.value)`。
   - `SearchBoardHeader` 新增可选 prop `activeFilterCount?: number`，非零时在筛选 `Chip` 显示 `筛选 · ${sortLabel} · ${activeFilterCount}`。
3. **`nsh/workbench/search/SearchFilterDialog.tsx`** (152 行)
   - 接入 `countActiveSearchFilters`（来自 `search_workspace/search_filter_helpers.ts`），对 `"最新"` / `"不限"` 做默认值归一化后在弹窗顶部显示已启用筛选数。
4. **`nsh/workbench/PtiloSearchBoardView.tsx`** (621 行)
   - 接入 `countActiveSearchFilters` 与 `DEFAULT_SEARCH_FILTER_CRITERIA`，计算 `activeFilterCount()` 并新增 `resetFilters()`，透传给 `SearchBoardHeader` 与 `SearchResultsPane`。

## 约束与验证
- 零硬编码 Hex（正则扫描 0 命中）。
- 零 `errorContainer`（grep 扫描 0 命中）。
- 未触碰 `PtiloRecommendPage`、`PtiloQuickReview*`、`TopBar*`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`。
- 所有改动文件均 `<= 1000` 行。
- **测试阻塞记录**：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh test search/SearchResultsPane.test.tsx --target macos` → `exit 127: /bin/sh: nsh: command not found`
  - `ls -la /Users/glow/.nsh/bin /Users/glow/.local/bin/nsh` → `Operation not permitted`（沙箱拦截访问）。
  - `/Users/glow/.local/zeron-cli/zeron --version` → `zeron-engine 0.3.39`（可用，但无直接 `run` 子命令）。
- **建议后续**：在非沙箱终端执行：
  `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 nsh test search/SearchResultsPane.test.tsx --target macos`
