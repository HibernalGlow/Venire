# Handoff: V29-R163-HEL-UI-PG-LIB-MAIN

- **Task**: `PtiloLibraryPage.tsx` 书库主页 Tab 栏、批量操作与空态引导无障碍及动态明暗语义色优化
- **Modified**: `nsh/workbench/pages/PtiloLibraryPage.tsx`
- **Props / Export Contract**: 保持完全不变（未改动任何 import、export 或 `PtiloLibraryPageProps`）
- **Guardrails**: 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`

## 变更摘要

1. **Tab 栏 (`renderSectionSwitcher`)**
   - 外层容器新增 `accessibilityLabel="书库分区切换栏"`。
   - 每个 `ButtonGroupItem` 补齐 `accessibilityLabel={`${sec.shortLabel}分区${isSel ? "（当前选中）" : ""}`}` 与 `accessibilityState={{ selected: isSel }}`。
   - 图标颜色显式绑定动态语义色：`isSel ? theme().colors.onSecondaryContainer : theme().colors.onSurfaceVariant`。
2. **筛选芯片栏与标签筛选栏 (`renderFilterChipStrip` / `renderTagFilterBar`)**
   - 站点锁定、标签筛选、排序、多选作品、整理按钮补齐描述性 `accessibilityLabel` 与 `accessibilityState`（含 `selected` / `expanded`）。
   - 标签筛选卡片补齐 `accessibilityLabel` 与 `borderColor: theme().colors.outlineVariant`，所有标签 `Chip` 补齐 `accessibilityState={{ selected }}`。
3. **批量操作栏 (`renderBatchToolbar`)**
   - 卡片补齐动态 `accessibilityLabel` 与 `borderWidth: 1` / `borderColor: theme().colors.outlineVariant` 以增强明暗模式对比度。
   - 「全选 / 反选」补齐 `accessibilityState={{ selected: allSelected }}`；「移入策展夹」「加入 Keep」「取消收藏」补齐数量感知 `accessibilityLabel` 与 `accessibilityState={{ disabled: count === 0 }}`；「完成」补齐语义标签。
4. **空态引导与状态提示 (`renderMasonryGrid` / `statusBanner`)**
   - 空态卡片补齐基于 `emptyTitle` 与筛选状态的动态 `accessibilityLabel` 及 `outlineVariant` 边框。
   - 空态图标升级为 `Shape(circle, 56, surfaceContainerHigh / onSurfaceVariant)` 圆形语义徽章，标题与说明居中对齐。
   - 无筛选且传入 `props.onRefresh` 时提供 `lib-empty-refresh-btn`（「刷新」）引导按钮；`statusBanner` 卡片补齐 `accessibilityLabel` 与语义边框。
5. **侧栏 / 顶栏辅助按钮**
   - 补齐快捷设置、展开侧栏、设置、多窗口 `IconButton` 的 `accessibilityState={{ disabled: ... }}`。

## 验证说明

- 按工具约束未执行 `run_command` / `tsc` / 构建 / 提交，交由宿主机 AGY 兜底验证 `PtiloLibraryPage.tsx` 的类型检查、渲染与提交。
