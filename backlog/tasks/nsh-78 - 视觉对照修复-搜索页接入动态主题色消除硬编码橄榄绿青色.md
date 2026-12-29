---
id: NSH-78
title: '[视觉对照修复] 搜索页 PtiloSearchBoardView 接入动态主题色（消除 13 处硬编码橄榄绿/青色 Hex）'
status: To Do
assignee: []
created_date: '2026-12-29T15:05:00Z'
labels:
  - ui-parity
  - dynamic-color
  - theme
  - ptilo-search
priority: high
ordinal: 78000
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png
  - nsh/workbench/PtiloSearchBoardView.tsx
---

## Description

用户实机截图（标注「主题颜色动态」）显示：当系统/用户动态主题色为蓝青色时，搜索页中的 `nsh-m3` 控件（`Pixiv` / `全部` / `智能` Chip、`搜索` 按钮、`定制布局`、`分组`/`刷新`/`隐藏`/`清空` 文本按钮）均正确渲染为蓝青色，但**搜索主输入卡片背景是深橄榄绿**、**预设卡片与右侧预览栏背景偏绿暗色**、**搜索历史与置顶卡片背景是硬编码深青色**，整页配色严重割裂。

## Root Cause (源码定位)

- `nsh/workbench/PtiloSearchBoardView.tsx:125-138` **完全没有调用 `useVenireExpressiveTheme()`**，而是直接硬编码了 13 个静态颜色函数：
  - `rootBg = () => (dark() ? "#10130E" : "#F6F8F3")`
  - `sidePaneBg = () => (dark() ? "#151912" : "#EDF2E7")`
  - `pillBg = () => (dark() ? "#1E231B" : "#E8EDE3")`
  - `pillBorder = () => (dark() ? "#2D3428" : "#D3DCCB")`
  - `activePillBg = () => (dark() ? "#2E3D21" : "#D6E8C4")`
  - `activePillText = () => (dark() ? "#C6E5A6" : "#25490F")`
  - `searchCardBg = () => (dark() ? "#283D16" : "#E3F0D6")`
  - `historyCardBg = () => (dark() ? "#123C3C" : "#E1F2F2")`
  - `textPrimary` / `textSecondary` / `textMuted` / `accentGreen` / `catTeal`
- 这些硬编码色值未随 `VenireExpressiveThemeProvider` 的动态强调色（`primaryContainer` / `tertiaryContainer` / `surfaceContainer*`）切换。

## Acceptance Criteria

- [ ] `PtiloSearchBoardView.tsx` 接入 `useVenireExpressiveTheme()`，完全移除第 125–138 行的 13 处硬编码 Hex。
- [ ] 搜索主卡片改用 `colors.primaryContainer`（或低饱和主题 tonal surface），搜索历史与置顶卡片改用 `colors.tertiaryContainer` / `secondaryContainer` 派生色，根背景/侧边栏/预设卡改用 `colors.surface` / `colors.surfaceContainerLow` / `colors.surfaceContainer`，文字与边框改用 `onSurface` / `onSurfaceVariant` / `outlineVariant`。
- [ ] 在至少两种动态种子色（如 `ptiloSage` 绿色与蓝青色系统强调色）及深/浅模式下验证搜索页主卡片、预设卡片、历史卡片与 `nsh-m3` 按钮配色统一协调。
- [ ] 运行 `cd nsh/workbench && nsh check --offline` 与搜索工作台相关测试通过。
