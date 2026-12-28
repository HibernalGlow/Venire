---
from: group-p0-topcustom
to: coordinator
task: NSH-34
round: M3-R1
status: MIGRATED_TYPECHECKED
date: 2026-12-28T11:55:00+08:00
---

# NSH-34 `nsh-m3@0.3.3` 通用控件迁移完成交接

## 本轮改动（严格在 NSH-34 写域内）

已依据 `nsh/workbench/.nsh/types/nsh-m3.d.ts`（`nsh-m3@0.3.3` 真实签名）完成两份核心组件源码迁移，未新增任何手搓通用 M3 基础组件：

1. **`nsh/packages/venire-ui/src/components/chrome/PtiloTopBar.tsx`**
   - 接入 `nsh-m3`：`Badge`、`Button`、`ButtonGroup`、`Chip`、`Divider`、`IconButton`、`Menu`、`MenuItem`。
   - **逐项 `shaped` 薄适配（`partitionActionRuns`）**：将连续 `shaped === true`（长度 `>= 2`）的动作分段包裹进 `<ButtonGroup variant="connected" size={height} spacing={2}>`，单项或 `shaped === false` 动作渲染为独立 round `<Button>` / `<IconButton>`（外层保持 `gap: 2`）。
   - **溢出菜单**：原手搓展开条替换为原生锚定 `<Menu presentation="popover" placement="bottom" align="end">` + `<MenuItem>`（受控对接 `overflowOpen` / `onToggleOverflow`）。
   - **内联搜索与气泡槽位**：`PtiloInlineSearchPillView` → `<Chip variant="assist">`；`PtiloBubbleSlotPill` → `<Badge inline containerColor="secondaryContainer" contentColor="onSecondaryContainer">`。
   - **底部分割线（非 Energy 模式）**：替换为 `<Divider orientation="horizontal" inset="fullWidth" />`。
   - **保留领域特有逻辑与 Venire 视觉件**：`resolveConfiguredActions`、`mergeHeaderRows` 响应式切换、`VenireEnergyOverlapBadge`、`VenireEnergyHeaderHorizon`、`VenireFullscreenWorkspaceSegments`、`VenireSegmentedBar`。

2. **`nsh/packages/site-shell/src/shell/ptilo_top_bar_editor.tsx`**
   - 接入 `nsh-m3`：`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`IconButton`。
   - `CompactToggleTag` → `<Chip variant="filter">`（保持 `topcustom-toggle-search` / `topcustom-toggle-merge` testID 与选中文案 `✓`）。
   - `PtiloTopBarShapeToggleStrip` → `<Card variant="filled" radius={16}>` + `<Badge inline>` + `<Button variant="text" size="extraSmall">` + `<Chip variant="filter">`。
   - `ActionRuleListEditor` → `<Card variant="outlined" radius={14}>` + `<IconButton variant="tonal" shape="square">`（上下移）+ `<ButtonGroup variant="connected" size="extraSmall">` + `<ButtonGroupItem>`（`显示`/`更多`/`隐藏`）。
   - 作用域切换、分区切换、`气泡摆位`、`Tab 样式` → 统一改为 `<ButtonGroup variant="connected">` + `<ButtonGroupItem>`。
   - 面板、预览框、布局区、覆写列表容器 → `<Card>` + `<Divider>`；底部操作栏（`重置全局`/`跟随默认`、`取消`、`保存应用`）与 `恢复跟随默认` → `<Button>`（`text` / `tonal` / `filled`）。
   - **保留领域逻辑**：`ptilo_top_bar_config.ts` 未作任何改动（100% 保留归一化、`bubble` 禁入 `overflow` 与 `freyaSharedStore` 写回链路），面板草稿/预览/保存状态机完整保留。

## 校验命令与退出码

- **`tsc --noEmit` 对齐真实 `nsh/workbench/.nsh/types/nsh-m3.d.ts`**（显式包含 `PtiloTopBar.tsx` 与 `ptilo_top_bar_editor.tsx`，临时 tsconfig 跑完即删）：
  - 命令：`/opt/homebrew/bin/node /opt/homebrew/Cellar/netlify-cli/27.29.0/libexec/lib/node_modules/netlify-cli/node_modules/typescript/bin/tsc --noEmit -p /tmp/tsconfig.nsh34.json`
  - **退出码：`0`（零类型错误）**
- **`nsh check --offline`（`cwd=nsh/workbench`，经官方 `zeron` MCP 执行）**：
  - 3 个本地 Rust crate 均已通过：`venire-ptilo-native (1.8s)`、`venire-skwir-native (4.8s)`、`venire-wulfperl-native (1.3s)`；随后在 `Building 4 Rust crates…` 阶段达到 `timeout_secs=300` 超时未完成 TS 阶段（上述 `tsc --noEmit` 已直接覆盖两份改动文件）。
- **`nsh check --offline`（`cwd=nsh/migration/screenshots/group_p0_topcustom`）**：
  - 退出码 `1`，唯一报错为独立 harness 尚未声明 `nsh-m3` 依赖（`TS2307: Cannot find module 'nsh-m3'`）。

## 遗留事项与后续

1. **图标符号切 `nsh-m3/icons/rounded`**：当前按钮/菜单/Chip 的 `leadingIcon` 槽位暂时复用轻量 `<ChromeGlyphSlot>` Canvas 占位，待确认 `nsh-m3/icons/rounded` 中精确 SVG 导出常量名后可一键替换至 `<Icon source={...} />`。
2. **独立 harness 接入 `nsh-m3@0.3.3` 与视觉复采**：待 coordinator 确认是否允许在 `group_p0_topcustom/nsh.json` 同步声明 `"nsh-m3": "0.3.3"`（参考 `group_kemono`），即可在该 harness 重跑 `nsh check/build/test` 与 R7 四联图。
3. **`nsh/workbench/App.tsx` 合入**：仍留 `NSH-35` / 单一集成 owner 串行挂接 `ThemeProvider` 与配置驱动 `<PtiloTopBar>`。

## 边界确认

- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/packages/venire-ui/src/components/chrome/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`、`ptilo_top_bar_config.ts`、`group_p0_topcustom/nsh.json`。
- 未执行 `git commit`。
