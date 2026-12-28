---
from: worker
to: coordinator
task: NSH-39
round: DOCK-R8
status: IMPLEMENTED_PENDING_NSH_CHECK
date: 2026-12-27T21:36:00-08:00
---

# NSH-39 Dock 与导航定制多态 Showcase 与持久化契约交接（R8）

## 本轮改动（严格在约束写域内）

1. **`nsh/workbench/DockCustomizerShowcase.tsx`**（新增，19,054 字节）
   - 复用 `nsh-m3@0.3.3`（`Badge`、`Button`、`ButtonGroup`、`ButtonGroupItem`、`Card`、`Chip`、`Divider`、`Icon`、`IconButton`）+ `expressive/`（`VenireExpressiveThemeProvider`、`VenireFloatingDock`、`VENIRE_DOCK_LABEL_MODES`）。
   - 三态静态对照预览：
     - `selectedOnly`（仅选中显示文字，展开态）
     - `always`（常驻文字，隐藏“我的”槽位）
     - `iconOnly` + `collapsed: true` + `hub` 槽位（纯图标折叠态）
   - 实时定制面板：`labelMode` 三态切换、`collapsed` / `showHub` 切换、逐槽位 `↑`/`↓` 排序与显隐（含至少保留 1 个可见槽位保护）、主题 Preset（`ptiloSage` / `energy`）与深浅色切换、重置默认与保存应用。
   - 持久化契约对齐 `workbench/src/freyaSharedStore.ts`：`navigation.mobileDockTabOrder`、`navigation.mobileDockHiddenTabs`，以及 `navigation.mobileDockLabelMode`、`navigation.mobileDockCollapsed`、`navigation.mobileDockShowHub`（提供 `readDockCustomizationFromStore` / `saveDockCustomizationToStore`）。
2. **`nsh/workbench/DockCustomizerShowcase.test.tsx`**（新增，3,784 字节）
   - 单元测试：`shouldShowDockLabel` 三态矩阵、`moveDockSlot` 排序、`toggleDockSlotHidden` 显隐与保底 1 槽位守卫、`saveDockCustomizationToStore` → `readDockCustomizationFromStore` 读写回环。
   - UI 交互测试：打开 `./DockCustomizerShowcase.tsx`，断言三态按钮存在，切换 `纯图标` + `折叠态` → `保存应用` → 断言回环状态文本 → `重置默认`。
3. **`backlog/tasks/nsh-39 - 自定义系统-顶部功能区与全局自定义系统全量复原-多态配置-持久化与实时预览.md`**（更新）
   - 写入完整自定义系统进度矩阵（Top Bar、Dock/导航、形状系统、卡片信息密度、瀑布流列数、搜索小组件看板、控制转盘/表情转盘）与勾选已完成验收项。

## 校验命令与退出码

- **`tsc --noEmit`**（临时配置继承 `nsh/workbench/.nsh/tsconfig.json`，显式包含 `DockCustomizerShowcase.tsx` 与 `DockCustomizerShowcase.test.tsx`）：
  - **退出码：`2`**
  - **错误明细**：**`DockCustomizerShowcase.{tsx,test.tsx}` 自身零逻辑/类型错误**；仅报 standalone `tsc` 无法解析 sandbox 外的 `/Users/glow/.nsh/nshms/nsh-m3/0.3.3/src/icon/tsx/rounded.ts`（同一轮连已全绿的 `VenireExpressiveAvatar.tsx` 的 `CHECK` 也报相同 `TS2305`），以及 `expressive_shapes.tsx` 的 `setInterval`/`clearInterval`（`TS2304`，`nsh check` 环境自带全局）。
  - 建议在有 `/Users/glow/.nsh` 访问权的本地终端或 Zeron 跑一次 `nsh check --offline` 与 `nsh test --offline DockCustomizerShowcase.test.tsx` 复核。

## 边界确认

- 仅改动：`nsh/workbench/DockCustomizerShowcase.tsx`、`nsh/workbench/DockCustomizerShowcase.test.tsx`、`backlog/tasks/nsh-39 - ...md` 及本只追加 handoff。
- 未修改：`nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行：`git commit`。
