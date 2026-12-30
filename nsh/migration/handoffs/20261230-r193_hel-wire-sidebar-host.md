# V29-R193-HEL-WIRE-SIDEBAR-HOST Receipt

- **Date**: 2026-12-30
- **Scope**: 盘点并接线 `DesktopDetailSidebarHost.tsx` / `DesktopDetailSidebarHostParts.tsx` 与 `flutter_parity/venire_novel_reader/`，确保语义色与 `string` `accessibilityLabel` 签名。
- **Conflict guard**: 未触碰 `bento_detail_surfaces_parity.tsx`、`side_detail_shell_parity.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`、`vendor/`、`venire_swimlane`、`venire_telegram_ui`、`done_queue.jsonl`、`App.tsx`。

## Findings

1. **`nsh/workbench/src/flutter_parity/venire_side_detail/` 不存在**：侧栏详情 parity 文件实际位于 `nsh/packages/venire-ui/src/components/detail/side_detail_shell_parity.tsx` 与 `side_detail_media_parity.tsx`（按 R192 冲突规避保持只读）。
2. **`DesktopDetailSidebarHost.tsx` (459 行) 与 `DesktopDetailSidebarHostParts.tsx` (349 行)**：已在 `nsh/workbench/App.tsx` 中按 `dockedLeft` / 非 `dockedLeft` 双分支活挂载，已接线 `PtiloSidebarModeSwitcher`、`PtiloSidebarResizeHandle`、`PtiloFloatingDragHeader`、`PtiloDetailSidebarTabStrip`、`PtiloDetailModuleOrderCustomizer` 与 `DesktopDetailCollapsedEdgePill`；语义色与 `string` `accessibilityLabel` 合规，零禁用属性。
3. **`flutter_parity/venire_novel_reader/`**：
   - `controller_and_view.tsx` 中插图预览 `<Image>` 缺少 `objectFit: "cover"`。
   - `NovelReaderView` 原先使用手写简化顶栏，未接线 `chrome_and_overlays.tsx` 导出的真实工具条/面板组件。

## Changes Made

- `nsh/workbench/src/flutter_parity/venire_novel_reader/controller_and_view.tsx`（更新后 587 行）：
  - 为 `NovelFloatingScrubberCapsule` 插图预览 `<Image>` 补齐 `objectFit: "cover"`。
  - 接线 `chrome_and_overlays.tsx` 导出的真实组件到 `NovelReaderView`：`NovelFloatingHeaderPill`（替代手写顶栏）、`NovelCompactFloatingToolbar`（目录/搜索/TTS/日夜纸张切换/书签）、`NovelTocMarksSheet`（目录与书签面板）、`NovelSearchSheet`（正文检索，接入 `searchNovelFallback`）。
  - 新增 `darkPaperOverride` 信号实现语义色日夜纸张切换（`colors.surfaceContainerLowest` / `colors.surface` + `colors.onSurface`）。
  - 移除未使用的 `IconButton` 导入。

## Static & Runtime Verification

- **静态检查**（4 个核心文件）：
  - `DesktopDetailSidebarHost.tsx`: 459 行，`forbidden=[]`，`img_no_objectFit=0`
  - `DesktopDetailSidebarHostParts.tsx`: 349 行，`forbidden=[]`，`img_no_objectFit=0`
  - `controller_and_view.tsx`: 587 行，`forbidden=[]`，`img_no_objectFit=0`
  - `chrome_and_overlays.tsx`: 557 行，`forbidden=[]`，`img_no_objectFit=0`
- **真机/测试命令**：
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/.nsh/bin/nsh test --target macos DesktopDetailSidebarHost.test.ts`
  - 结果：沙箱拦截返回 `/bin/sh: line 1: /Users/glow/.nsh/bin/nsh: Operation not permitted`。
  - 需在宿主 macOS 终端或放行 `nsh` 的环境下补跑 `nsh test --target macos DesktopDetailSidebarHost.test.ts` 及真截图 harness 复采。
