---
id: NSH-72
title: Rossi Reader 领域逻辑下沉 Rust Core 与零拷贝句柄桥接（含放大镜与径向菜单边界）
status: In Progress
assignee:
  - '@hel'
created_date: '2026-12-29 00:05'
updated_date: '2027-01-02 03:15'
labels:
  - rust-first
  - rossi
  - reader
  - nshm
  - gpu
  - p1
dependencies:
  - NSH-60
  - NSH-61
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
配合 `NSH-61`（Rossi/Roselle Reader 移植），避免阅读器业务规则在 TSX 侧持续堆积，落地三层解耦与专用交互补齐：

1. **领域逻辑下沉无框架 Rust Core**：
   - 将 `nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`、`rossi_reader_lru.ts` 中仍留在 TS 侧的阅读模式（横/纵/条漫/跨页）、横长页拆分、自动裁切、页码与预加载窗口计算逐步迁移至框架无关的 `rossi-reader-domain` / `rossi-reader-engine`（零 `nsh-core` / `gpui` / `frb` 依赖）。
2. **零拷贝资源句柄桥接**：
   - 衔接现有 `core/rossi_rust/gpu_present/` 图像解码与 GPU 呈现管线，经薄 `nshm` 仅传递资源 ID、缓存键与原生缓冲区句柄，严禁通过 JSON Snapshot 传输像素或压缩包字节流。
3. **Reader 局部放大镜（Magnifier）**：
   - 手指跟踪与放大镜视觉叠层留在 NSH UI 线程（原生手势 + Canvas/Image），几何与触摸区映射规则由 Rust Core 提供配置。
4. **径向菜单（Radial Menu）边界决策与实现**：
   - 普通速拨操作直接采用 `nsh-m3 FabMenu`；若保留 Rossi 多环多层扇区 `flutter_ray_menu` 交互，则在 `nsh/packages/venire-ui/` 实现轻量 TSX `RadialMenu`（绘制、动画与手势留前端，可选动作配置走 Rust）。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `rossi-reader-domain` / `rossi-reader-engine` 承接阅读模式、跨页拆分、裁切与预取窗口算法，且无 `nsh-core` / `gpui` / `frb` 依赖
- [ ] #2 `nshm` 阅读器桥接全程使用资源 ID / 句柄，无大图像或归档字节流的 JSON 序列化
- [ ] #3 完成 Reader 局部放大镜交互与手势冲突测试（缩放/翻页/放大镜互不抢占）
- [ ] #4 明确 `FabMenu` vs 多环 `RadialMenu` 归属并完成对应组件与单测
<!-- AC:END -->


> **2026-12-29 路线更新**：Reader 改为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，以 Rosier 性能为硬门槛，见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 NSH-81（总控）… NSH-87。本卡与之冲突的条目（纯 TSX 实现 / 多层 `<Image>` 主画面）以新卡为准，其余内容已并入 NSH-83 / NSH-84 / NSH-85 / NSH-87。
