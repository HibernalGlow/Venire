---
id: NSH-77
title: '[视觉对照修复] 跨页顶栏动作按钮与空间/控件形态统一（推荐页 vs 关注动态 vs Flutter 原版）'
status: To Do
assignee: []
created_date: '2026-12-29T15:05:00Z'
labels:
  - ui-parity
  - design-system
  - polish
  - topbar
priority: medium
ordinal: 77000
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png
  - nsh/workbench/pages/ptilo_recommend_page_sections.tsx
  - nsh/workbench/pages/ptilo_following_page_header.tsx
---

## Description

用户截图（6 个相切圆形描边图标按钮行：`≡` / `18+` / 刷新 / 筛选 / 搜索 / `⋮`）及跨页对比显示，各页面顶栏操作按钮的容器样式、描边、圆角和间距（空间/控件形态）明显不统一，且与 Flutter 原版 `tab-following.png` / `tab-search.png` 的 tonal 填充按钮组视觉语言不一致。

## Root Cause (源码定位)

1. **推荐页** (`nsh/workbench/pages/ptilo_recommend_page_sections.tsx:215-282`)：
   - `RecommendHeaderBar` 的 `actionGroup` 在 `<ButtonGroup variant="connected" size={36} spacing={2}>` 内直接放入 6 个 `<IconButton variant="outlined" size={36}>`。
   - 结果渲染出 6 个**带 1px 细灰描边的独立正圆**紧紧相切，而不是 M3E 连接式圆角矩形 tonal 胶囊组。
2. **关注动态页** (`nsh/workbench/pages/ptilo_following_page_header.tsx:91-116`)：
   - 右侧操作按钮使用**独立圆形 `variant="tonal"`** `IconButton`（`size={34}`，`gap: 6`，无 `ButtonGroup`，无描边）。
3. **尺寸、间距与容器变体跨页漂移**：
   - `推荐页`：`size={36}` + `spacing={2}` + `outlined`。
   - `关注动态`：`size={34}`（compact `30`）+ `gap={6}` + `tonal`。
   - 对比 Flutter 原版：顶栏动作区统一使用**柔和填充（`surfaceContainerHigh` / `tonal`）**且无硬描边，连接组内圆角按 M3E connected shape 收敛。

## Acceptance Criteria

- [ ] 统一推荐页、关注动态页、搜索页顶栏动作按钮组的容器变体（改为 tonal 填充，移除刺眼 `outlined` 独立圆框）、尺寸规范（桌面统一 `34` 或 `36`）与间距（组内 `2px` / 独立 `6px`）。
- [ ] 对照 Flutter 原版 `tab-following.png` / `tab-search.png` 验证 `RecommendHeaderBar` 的 6 按钮行（含 `18+` 选中态与未选中态）视觉一致性。
- [ ] 更新或新增组件测试与 `nsh check --offline` 通过（exit 0）。
