---
id: NSH-61
title: Roselle/Rossi Reader 移植（参考 Roselle GPUI 优化写法 + Rossi 顶栏/底栏 UI，NSH TSX 跨端）
status: To Do
assignee: []
created_date: '2026-12-28 18:48'
updated_date: '2026-12-28 18:48'
labels:
  - nsh
  - rossi
  - roselle
  - reader
  - performance
  - p0
dependencies:
  - NSH-60
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
参考 Roselle 前端 GPUI 优化后的写法与性能策略，使用 **NSH TSX**（兼顾移动端，不内嵌 GPUI）实现高性能跨端 Reader，同时**UI 整体保留 Rossi 版本风格（重点是顶栏和底栏）**：

1. **架构与写法**：对照 Roselle GPUI 优化思路梳理视口裁剪、分页/双页、解码队列、内存 LRU、预取窗口与状态驱动，落地到 `nsh/packages/reader-kit/` 与 `nsh/packages/venire-ui/`（复用 `nsh-m3 0.3.3` + `nsh-base` 模板）。
2. **UI 风格**：顶栏、底栏、工具条交互以 **Rossi 版本**为准，沉淀为可复用的 TSX 组件（禁止堆进 `App.tsx`）。
3. **性能优化**：全面向 Roselle 看齐（首帧解码优先级、邻页预加载、超高清图分片/降采样、虚拟列表零抖动、滚动与缩放不触发全树重渲染）。
4. **后端走 `nshm`**：解码、归档读取、目录扫描、状态与预取调度下沉 Rust 并通过 `nshm` 暴露稳定 UI Facade，保持老版 Flutter 兼容。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 完成 Roselle GPUI Reader 优化点 → NSH TSX + Rust `nshm` 映射与核心实现，不内嵌 GPUI。
- [ ] #2 顶栏与底栏 UI 完整对齐 Rossi 版本，支持桌面端与移动端自适应。
- [ ] #3 `nsh check --offline` 零报错，配套渲染与交互单测通过。
<!-- AC:END -->


> **2026-12-29 路线更新**：Reader 改为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，以 Rosier 性能为硬门槛，见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 NSH-81（总控）… NSH-87。本卡与之冲突的条目（纯 TSX 实现 / 多层 `<Image>` 主画面）以新卡为准，其余内容已并入 NSH-83 / NSH-84 / NSH-85 / NSH-87。
