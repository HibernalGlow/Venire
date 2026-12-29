---
id: NSH-79
title: '[视觉对照修复] 关注动态页顶栏/筛选栏与 Flutter 原版对齐（消除 outlined/tonal 混用与重复筛选入口）'
status: To Do
assignee: []
created_date: '2026-12-29T15:05:00Z'
labels:
  - ui-parity
  - design-system
  - ptilo-following
priority: medium
ordinal: 79000
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png
  - nsh/workbench/pages/ptilo_following_page_header.tsx
  - nsh/workbench/pages/ptilo_following_page_sections.tsx
---

## Description

对比 Flutter 原版 `tab-following.png` 与当前 NSH 截图，关注动态页顶部三行工具栏在空间间距、容器样式（`outlined` 与 `tonal` 混用）、按钮尺寸与操作入口上存在明显不一致。

## Root Cause (源码定位)

1. **第二行工具栏同一行内 `outlined` 与 `tonal` 混用** (`ptilo_following_page_sections.tsx:55-205`)：
   - 左侧 `全部 v`、`按画师分组`、`仅看未收藏`、`隐藏 AI` 为默认 **`outlined` `<Chip>`**（带描边、透明底）。
   - 紧邻的自定义快捷栏图标按钮（`IconButton variant="tonal" size={32}`）和右侧 `筛选`、`排序`、`信息流`（`Button variant="tonal"`）均为 **实心 `tonal`** 无描边样式。
2. **重复的「筛选」入口**：
   - 第二行左侧 `全部 v` (`following-filter-button`) 与右侧 `筛选` (`following-filter-sheet-btn`) 打开的是同一筛选面板。
3. **顶部媒体透镜切换组与 Flutter 原版不一致** (`ptilo_following_page_header.tsx:30-78`)：
   - Flutter 原版 `tab-following.png` 为 `全部 60`（选中态带数字）+ 纯图标按钮（`插画`、`小说`）；NSH 桌面端同时展开显示 `全部 30`、`插画 30`、`小说` 三段文字，占宽过大。
4. **第三行画师 Rail 样式割裂**：
   - `全部 (30)` 为实心选中态，右侧画师 Chips 为 `outlined` 描边态，与第二行同样存在高度/间距不统一（`32px` vs `34px`、`gap: 6` vs `gap: 8`）。

## Acceptance Criteria

- [ ] 统一关注动态页顶栏、筛选栏、画师 Rail 的容器视觉变体（统一采用柔和 `tonal` 填充风格对齐 Flutter `tab-following.png`，不再在同一行混用 `outlined` Chip 与实心 `tonal` Button）。
- [ ] 统一三行控件的高度与间距节奏（桌面端对齐同一高度档位与 `gap` 基准）。
- [ ] 桌面端媒体透镜组对齐 Flutter 原版紧凑样式（或明确保留/收敛数字展示），并去除/区分重复的「筛选」入口。
- [ ] 运行 `cd nsh/workbench && nsh check --offline` 通过，并附上与 `tab-following.png` 的对比截图验证。
