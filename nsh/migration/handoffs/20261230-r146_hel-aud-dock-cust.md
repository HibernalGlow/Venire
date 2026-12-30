# R146 只读审计：`nsh/workbench/DockCustomizerShowcase.tsx`

- **任务ID**：`V29-R146-HEL-AUD-DOCK-CUST`
- **范围**：只读审计 `nsh/workbench/DockCustomizerShowcase.tsx`（Showcase 入口）
- **约束核对**：未改动业务代码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。

## 1. 硬编码 hex/RGB 颜色与主题 token 建议

- **结论**：文件内 **0 处** 硬编码 `#hex`、`rgb()`、`rgba()`、`hsl()` 颜色字面量。
- **现有用法**：背景与文字色通过 `isDark() ? VENIRE_EXPRESSIVE_SURFACES.dark.* : VENIRE_EXPRESSIVE_SURFACES.light.*` 手动分支（涉及 `canvas`、`onSurface`、`onSurfaceVariant`）；容器色已直接传 `nsh-m3` 语义 token（`surfaceContainerLow`、`surfaceContainer`、`surface`、`secondaryContainer`、`onSecondaryContainer`）。
- **建议 token 收敛**：
  - `canvas` → 使用 `nsh-m3` 动态色板 `background` / `surface`
  - `onSurface` / `onSurfaceVariant` → 改由主题上下文提供的 `onSurface` / `onSurfaceVariant` 读取，避免在组件层手动写 `isDark()` 双色分支导致与动态主题不同步。

## 2. 硬编码中英文文案与 `nsh-i18n` key 建议

文件当前未接入 `nsh-i18n`，存在以下硬编码文案（括号内为建议 key）：

- **模式标签**（`DOCK_LABEL_MODE_LABELS`）：`仅选中`（`dock.labelMode.selectedOnly`）、`常驻文字`（`dock.labelMode.always`）、`纯图标`（`dock.labelMode.iconOnly`）
- **槽位目录**（`DOCK_CATALOG`）：`推荐`（`dock.tab.recommend`）、`发现`（`dock.tab.discover`）、`榜单`（`dock.tab.ranking`）、`收藏`（`dock.tab.library`）、`我的`（`dock.tab.me`）
- **标题与状态**：`Dock 与导航定制（NSH-39 R8）`（`dock.customizer.title`）、`未修改（默认 selectedOnly · 5 槽位可见）`（`dock.customizer.statusDefault`）、`已保存(...)` 模板串（`dock.customizer.statusSaved`，含 `count`/`mode`/`collapsed`/`visible` 插值）、`已重置为默认草稿（点击保存应用写回）`（`dock.customizer.statusReset`）
- **预设与主题按钮**：`切 Energy` / `切 Sage`（`dock.preset.switchEnergy` / `dock.preset.switchSage`）、`切浅色` / `切深色`（`dock.theme.switchLight` / `dock.theme.switchDark`）
- **三态对照区**：`三态对照`（`dock.matrix.badge`）、`selectedOnly / always / iconOnly + collapsed 折叠态`（`dock.matrix.subtitle`）、三条编号说明（`dock.matrix.selectedOnly` / `dock.matrix.always` / `dock.matrix.iconOnlyCollapsed`）
- **实时预览与操作**：`实时定制预览`（`dock.live.title`）、`折叠态`（`dock.toggle.collapsed`）、`显示 Hub 槽位`（`dock.toggle.showHub`）、`已隐藏` / `显示中`（`dock.slot.hidden` / `dock.slot.visible`）、`重置默认` / `保存应用`（`dock.action.reset` / `dock.action.save`）
- **无障碍与点击反馈**：`快捷空间`（`dock.hub.accessibilityLabel`）、`上移 ${label}` / `下移 ${label}`（`dock.slot.moveUp` / `dock.slot.moveDown`）、`点击了 Hub 快捷空间槽位` / `点击了实时预览 Hub 槽位`（`dock.customizer.hubClicked` / `dock.customizer.liveHubClicked`）

## 3. 平行手搓 M3 风险与 `nsh-m3 0.3.3` 复用评估

- **总体评估**：**无平行手搓 M3 原语风险**。已复用 `nsh-m3` 的 `Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`、`nsh-m3/icons/rounded` 及 `VenireExpressiveThemeProvider`、`VenireFloatingDock`。
- **局部改进点**：
  1. `Chip(variant="filter")` 文案中手动拼接了 `" ✓"`（`折叠态 ✓` / `显示 Hub 槽位 ✓`），应移除硬编码对勾符号，交由 `nsh-m3` Filter Chip 内置 `selected` 态图标呈现。
  2. 槽位列表每项外包独立 `Card(variant="outlined")` 形成多层 Card 嵌套，建议在正式设置页改为扁平列表行 + `Divider`。
  3. `DOCK_CATALOG` 当前借用占位图标（`SHUFFLE` 推荐、`PALETTE` 发现、`RESTART_ALT` 榜单、`EDIT` 收藏、`UNDO` 我的），合入主应用前需替换为语义一致图标。
  4. 当前使用 `createInMemoryDockStore()` 模拟持久化，合入正式设置页时需替换为真实 `freyaSharedStore`。

## 4. 最小单测覆盖建议

以下纯函数可零 UI 直接覆盖：

1. `resolveVisibleDockDestinations`：默认 5 槽位顺序、重复/非法 ID 去重过滤、全隐藏时保底保留 `catalog[0]`、`maxSlots` 截断。
2. `toggleDockSlotHidden`：显示/隐藏往返切换、仅剩 1 个可见槽位时拒绝继续隐藏。
3. `moveDockSlot`：相邻上/下移交换、首项上移/末项下移越界 no-op、未知 ID no-op。
4. `readDockCustomizationFromStore` / `saveDockCustomizationToStore`：读写 round-trip、非法/空 JSON 数组回退默认、未知 `labelMode` 回退 `selectedOnly`、`collapsed`/`showHub` 布尔字符串解析。
