---
id: NSH-70
title: 采纳 NSH 0.11.1 原生能力替代手搓层（缩放、吸顶、下拉刷新、拖放、DockArea 与 nsh/base）
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - nsh
  - native-primitives
  - nsh-base
  - refactor
  - p1
dependencies:
  - NSH-36
  - NSH-69
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
全仓检索确认当前 `nsh/packages/` 与 `nsh/workbench/` 尚未采纳多项 NSH 0.11.1 内置原生能力（`stickyHeaderIndices`、`zoomTo`、`DockArea`、`dragValue`、`nsh/base` `ColorPicker` / `TextView`、以及 `Scroll`/`List` 原生 `refreshing`/`onRefresh`）。

依据 [`backlog/decisions/nsh-three-layer-architecture-and-native-primitives.md`](../decisions/nsh-three-layer-architecture-and-native-primitives.md)，按模块逐步切换至 NSH 原生原语，缩小维护面：
1. **通用图片缩放**：普通查看场景使用 `Scroll` 原生双指缩放、缩放后双向平移、回弹、居中与 `zoomTo`（替代 `photo_view` 思路；Rossi 专属阅读器手势/跨页/GPU 层仍保留在 `reader-kit`）。
2. **分组吸顶与可见性**：设置页、库页等分组列表接入 `List.stickyHeaderIndices` 与 `viewability`（替代 `flutter_sticky_header` / `scrollview_observer`）。
3. **原生下拉刷新**：主信息流与列表接入 `Scroll` / `List` 原生 `refreshing` + `onRefresh`（配合 `nsh-m3 RefreshIndicator`）。
4. **通用拖放重排**：网格/标签/歌单重排建立在 `dragValue` / `canDrop` / `onDragOver` / `onDrop` 之上，仅写薄排序层。
5. **工作区基础分栏与停靠**：评估以 `DockArea` / `ResizablePanelGroup` 承接基础分栏、标签组与停靠拖动，明确 `plat` 需在 Rust 侧保留的高级命令/快照语义。
6. **`nsh/base` 行为控件**：核对并复用 `ColorPicker`、`TextView`（Markdown）、`Toast`/`ToastStack` 与 `Notifications`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 至少在详情/预览、分组列表、主信息流、可重排列表四类场景落地 NSH 原生 `Scroll` 缩放、`stickyHeaderIndices`、`refreshing/onRefresh` 与 `dragValue/onDrop`
- [ ] #2 输出 `DockArea` 与 Rossi `plat` 语义对照表，明确可直接替代的停靠行为与需保留在 Rust Core 的快照/撤销命令
- [ ] #3 核验 `nsh/base` `ColorPicker` / `TextView` / `Toast` 的可用性并替换重复手搓包装
- [ ] #4 `nsh check --offline` 与相关单测全部通过，桌面与移动端交互无回归
<!-- AC:END -->
