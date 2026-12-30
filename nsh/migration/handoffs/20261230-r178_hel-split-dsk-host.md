# V29-R178-HEL-SPLIT-DSK-HOST 回执

- **任务**：拆分 `nsh/workbench/src/DesktopDetailSidebarHost.tsx` 独立布局/徽标辅助至同目录 `DesktopDetailSidebarHostParts.tsx`，主文件压至 `<400` 行并保持全部既有导出。
- **日期**：2026-12-29

## 变更文件
- 新增 `nsh/workbench/src/DesktopDetailSidebarHostParts.tsx`（310 行左右）
  - 迁出类型与常量：`DesktopSidebarPresentationState`、`DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH`、新增 `DETAIL_TAB_STYLE_CYCLE`
  - 迁出纯布局/标签辅助：`resolveDesktopSidebarPresentationState`、`resolveDesktopSidebarHeaderDensity`、`resolveDesktopSidebarActiveWidth`、`resolveDesktopSidebarModeA11yLabel`
  - 迁出子组件：`DesktopDetailDockedHeader`、`DesktopDetailTabStripSection`、`DesktopDetailResponsiveBadgeRow`、`DesktopDetailModuleOrderSection`、`DesktopDetailCollapsedEdgePill`
  - 令牌修正：`DesktopDetailResponsiveBadgeRow` 切换按钮边框由未定义 `c().outline` 改为 `c().outlineVariant`，对齐同文件其余分隔线令牌
- 更新 `nsh/workbench/src/DesktopDetailSidebarHost.tsx`（由 ~576/643 行压至 ~397 行）
  - 导入并复用 `DesktopDetailSidebarHostParts.tsx` 的辅助函数与子组件
  - 完整再导出 `DESKTOP_SIDEBAR_COMPACT_HEADER_WIDTH`、`resolveDesktopSidebarPresentationState`、`resolveDesktopSidebarHeaderDensity`、`resolveDesktopSidebarActiveWidth`、`type DesktopSidebarPresentationState`
  - 原位保留 `PtiloDetailViewHostProps`、`PtiloDetailViewHost`、`DesktopDetailSidebarHostProps`、`DesktopDetailSidebarHost`

## 约束自检
- 未使用 `run_command`、`grep_search`、`list_dir`，仅使用 `view_file` / `write_to_file`
- 未将 `style` / `accessibilityLabel` / `accessibilityState` 写成箭头函数
- 未使用 `numberOfLines` / `accessibilityRole` / `errorContainer` / `outline`
- 未触碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`
- 零编译：交由宿主机 AGY 兜底执行类型检查、测试与提交

## AGY 验收建议
- 运行 `tsc` / NSH 静态检查确认 `DesktopDetailSidebarHost.tsx` 与 `DesktopDetailSidebarHostParts.tsx` 零类型错误及 `Parameters<typeof describeResponsiveMediaLayout>[0]` 推断正常。
