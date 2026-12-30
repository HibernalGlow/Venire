# V29-R170-HEL-SET-LEAF-F Handoff

- Date: 2026-12-30
- Scope: `nsh/packages/venire-ui/src/components/settings/`（4 个基础设置控件文件）
- Mode: 仅使用 `view_file` / `replace_file_content` / `write_to_file`；零编译、零测试、零构建、零提交（由宿主机 AGY 兜底）

## 已完成改动

1. **`PtiloFoundationSettingsPanel.tsx`**
   - 主题色核查：已全量接入 `useVenireExpressiveTheme()` 动态语义色，无硬编码 Hex / 固定黑白 / 橄榄绿 / 青色；新增 `errorColor = () => c().error` 用于保存错误提示。
   - 无障碍：`chip()` 补齐 `accessibilityLabel` 与 `accessibilityState={{ selected }}`；`stepper()` 加减按钮补齐 `accessibilityLabel`（`减少/增加${label}`）、`accessibilityState={{ disabled }}` 与边界置灰/拦截；保存按钮补齐 `accessibilityLabel`、`accessibilityState={{ disabled, busy }}` 与防重入保护。
   - 窄宽防裁切：面板改为 `width: "100%", maxWidth: 320`，布局/主题行补齐 `flexWrap: "wrap", rowGap: 6`，标题与标签补齐 `flexShrink: 1`，步进器按钮与数值固定 `flexShrink: 0`。
   - 中文文案/状态：新增 `saveError` 错误态提示（`保存设置失败，请重试`）。

2. **`PtiloSettingsBoundLeaves.tsx`**
   - 消除英文键名泄漏：`PtiloNetworkProxyBypassTile` 默认标题改为 `直连绕过系统代理`（移除 `(bypassSystemProxy)`）。
   - 无障碍与语义色：`PtiloNetworkModeOptionList` 补齐含不可用原因的 `semanticLabel` 与 `accessibilityState`（`checked`/`selected`/`disabled`），不可用说明改用 `scheme().error`；`PtiloWindowChromeSettingCard` 补齐 `accessibilityState`（`selected`/`disabled`）。
   - 窄宽防裁切与状态：`PtiloNetworkModeOptionList` / `PtiloWindowChromeSettingCard` / `PtiloPerformanceProfileSelector` 文本列补齐 `flexShrink: 1, minWidth: 0`，单选圆点与间距块固定 `flexShrink: 0`；帧率策略头部支持 `flexWrap: "wrap"`，并新增保存中中文提示 `正在保存配置…`。

3. **`PtiloSettingsLeafInputs.tsx`**
   - 无障碍：`PtiloSegmentedSwitchTile` 与 `PtiloConnectedPillGroup` 的 `accessibilityState` 补齐 `disabled`；`PtiloSettingSectionJumpPill` 触发器补齐 `accessibilityState={{ disabled }}`，`MenuItem` 补齐 `accessibilityLabel` 与 `accessibilityState={{ checked, disabled }}`。
   - 窄宽防裁切：行按钮、分组选项、跳转药丸与 `PtiloLabeledSliderRow` 文本容器统一补齐 `flexShrink: 1, minWidth: 0`，图标间距与数值文本补齐 `flexShrink: 0` 与 `marginLeft: 8` 防重叠。

4. **`PtiloSettingsLeafSections.tsx`**
   - 契约增强（向后兼容）：`PtiloSegmentedTileProps` 新增可选 `accessibilityState?: () => { checked?; selected?; disabled? }`，按钮合并输出并附带 `disabled: isDisabled()`。
   - 无障碍：`PtiloSettingsPaneHeader` 返回按钮与 `PtiloExpressiveDialogShell` 关闭按钮补齐 `accessibilityState={{ disabled }}`。
   - 窄宽防裁切：`PtiloSettingsSectionHeading`、`PtiloSettingsPaneHeader`、`PtiloSettingsGroupCard`、`PtiloSyncSectionHeading`、`PtiloExpressiveDialogShell` 标题/副标题/角标统一补齐 `flexShrink: 1, minWidth: 0`，trailing/close 区域补齐 `flexShrink: 0`。

## 约束核对

- 主题色核查：4 个目标文件均已使用动态明暗语义色，未检出硬编码 Hex/固定黑白/橄榄绿/青色。
- 未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` Telegram 业务码及 `done_queue.jsonl`。
- 未新增未核实导入，原有 `props`/`export` 契约全部保留（仅向后兼容新增可选 `accessibilityState`）。

## 宿主机 AGY 待办

- 执行 TypeScript/NSH 类型检查、相关单元测试、构建及提交。
