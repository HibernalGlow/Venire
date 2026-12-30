# V29-R168-HEL-UI-DLG-DENS Handoff

- **日期**: 2026-12-30
- **任务**: 优化瀑布流密度弹层动态明暗语义色、滑块/选项 `accessibilityLabel` / `accessibilityState`（含 `selected`）与中文标签
- **目标文件**: `nsh/packages/venire-ui/src/components/dialogs/ptilo_feed_density_popover.tsx`

## 改动摘要
1. **动态明暗语义色**:
   - 沿用现有 `useVenireExpressiveTheme()` 的 `onSurface`、`onSurfaceVariant`、`primary` 与 `Card` 的 `surfaceContainerHigh`，未引入新导入。
   - `Tree__MiniChoiceChip_build` 选中态增加动态语义色描边（`theme().colors.primary` / `transparent`）。
   - `Tree__SliderRow_build` 增加基于 `onSurfaceVariant`（0.22 透明度底轨）与 `primary`（进度条）的相对定位可视化滑块轨道，并在边界禁用态降低按钮透明度至 `0.5`。
   - `Tree__SwitchRow_build` 状态副文案按开关态动态切换 `primary` / `onSurfaceVariant`。
2. **无障碍（a11y）增强**:
   - `Tree__MiniChoiceChip_build`: 增加 `accessibilityLabel`（含选中状态提示）与 `accessibilityState={{ selected }}`。
   - `Tree__SliderRow_build`: 为行容器、当前值及 `-`/`+` 调节按钮包裹层补充中文 `accessibilityLabel` 与 `accessibilityState={{ disabled }}`。
   - `Tree__SwitchRow_build`: 补充中文 `accessibilityLabel` 与 `accessibilityState={{ checked }}`。
   - `Tree_PtiloFeedDensityPanel_build` / `Tree_showPtiloFeedDensityPopover`: 补充面板、弹层与完成按钮中文 `accessibilityLabel`。
3. **中文标签与信息层次**:
   - 新增 `DENSITY_HINTS` 为「紧凑 / 适中 / 宽松」显示当前预设中文说明。
   - 滑块行新增中文范围提示（`范围 min–max单位`），开关行新增中文状态文本（`已开启` / `已关闭`）。
   - 弹层标题下补充中文副标题「实时调整瀑布流列数、卡片间距与展示信息」。

## 契约与约束核对
- 原有 `FeedDensityLevel`、`PtiloFeedDensityPanelProps` 及全部 `export function Tree_*` 签名保持不变。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`。
- 按要求零编译/零命令执行，待宿主机 AGY 兜底类型检查、构建与提交。
