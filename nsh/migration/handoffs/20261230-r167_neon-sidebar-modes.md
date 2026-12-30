# R167 Neon Sidebar Modes Handoff (NSH-80)

- **Task**: `V29-R167-NEON-SIDEBAR-MODES` — NSH-80 详情侧栏模式闭环优化
- **Modified**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
- **Contract**: 保留全部原有 props / exports / `testID`，零未核实导入（仅新增已存在于 `detail_sidebar_modes_contract.ts` 的 `getSidebarModeMeta`），零编译。

## Changes
1. **动态明暗语义色与对比度闭环**：
   - 修复悬浮浮层遮罩（`floatingCenter` / `fullFloating`）原使用 `surfaceContainerLowest` 在浅色模式下泛白的问题，改用 `useVenireExpressiveTheme().colors.scrim` 语义遮罩色。
   - 按 `theme().isDark` 分级调优模式切换胶囊、停靠分割线、悬浮面板边框、占位卡容器与握把的语义色不透明度；`PtiloSidebarResizeHandle` 拖拽态补齐 `primaryContainer` 语义底色高亮。
   - `PtiloFloatingDragHeader` 贴边吸附提示态切换为实心 `primaryContainer`，快捷按钮与拖拽条前景/背景同步跟随 `primary` / `onPrimary` / `onPrimaryContainer` / `onSurface`，消除吸附态低对比度。
2. **无障碍语义补全（`accessibilityLabel` / `accessibilityState`）**：
   - `PtiloSidebarModeSwitcher`：切换栏补充容器标签，4 形态胶囊补充当前/切换中文语义与 `accessibilityState={{ selected }}`，展开/收起按钮外层补齐 `accessibilityLabel` 与 `accessibilityState={{ expanded }}`。
   - `PtiloFloatingDragHeader`：拖拽栏补充吸附/拖拽中文语义与 `accessibilityState={{ busy }}`，左停靠/居中/右停靠补 `selected` 状态，收起按钮补 `expanded: true`。
   - `PtiloSidebarPlaceholder`、停靠槽、折叠边缘展开胶囊、遮罩与悬浮面板均补全中文 `accessibilityLabel` 与 `expanded` 状态。
3. **文案与合规核验**：
   - 全文件无硬编码 Hex、无固定黑/白底色、无英文模式枚举泄漏到中文 UI（悬浮面板标签通过 `getSidebarModeMeta(effectiveMode).label` 生成）。
   - 未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。

## Verification (Host AGY)
- 请由宿主机 AGY 执行类型检查与 `PtiloDetailSidebarModes` 相关单测/构建及提交。
