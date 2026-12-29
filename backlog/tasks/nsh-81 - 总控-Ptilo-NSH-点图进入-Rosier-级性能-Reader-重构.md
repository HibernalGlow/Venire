---
id: NSH-81
title: '[总控] Ptilo NSH 点图进入 Rosier 级性能 Reader 重构（Rust nsh-gpu 视口 + Rossi 顶栏底栏 + 全功能迁移）'
status: To Do
assignee: []
created_date: '2026-12-29T15:30:00Z'
labels:
  - nsh
  - rossi
  - rosier
  - reader
  - performance
  - epic
  - p0
milestone: m-2
priority: high
ordinal: 81000
dependencies:
  - NSH-82
  - NSH-83
  - NSH-84
  - NSH-85
  - NSH-86
  - NSH-87
references:
  - backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md
  - vendor/rossi/vendor/rosier
  - vendor/rossi/lib/page/comic_read/view/
  - vendor/rossi/lib/reader/
  - vendor/rossi/rust/rosier_backend/
  - nsh/packages/reader-kit/src/rossi/
  - nsh/spikes/reader-gpu/
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
本次 Reader 重构的总控卡。**唯一目标是性能**：在 NSH 版 Ptilo 中点击任意图片，进入与 Flutter 版行为一致的 Reader（目前 Flutter 版经 `VenireImageReaderHost` 内嵌 Rossi `ComicReadPage`）。完整渲染链路的性能必须达到 Rosier（`vendor/rossi/vendor/rosier`，v0.23.0）的水平，并且争取超过。

技术路线以 [`nsh-reader-rust-gpu-viewport-rosier-parity.md`](../decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md) 为准：

- **视口用 Rust**：`nsh-gpu` 渲染器负责绘制。复用 Rosier GPUI 前端的算法和状态机，不复用 GPUI 视图树。
- **控件用 TSX**：顶栏与底栏外观保持 Rossi 原样，Rossi 的功能全部迁移，不删减。
- **解码与调度**：复用 `rosier_backend` / `wulfperl` 的后端优化（归档读取、线程池、取消、内存预算、AVIF dav1d / JXL）。

### 执行顺序（硬约束）

1. **NSH-82 最先做**：建好基准 harness，采集 Rosier 参考基线。基线没出来之前，任何实现都不得声称「性能达标」。
2. NSH-83（Rust 引擎）和 NSH-84（GPU 视口 + nshm）可以并行。NSH-85（顶栏、底栏、全功能）在 NSH-84 的 Facade 稳定后接入。
3. NSH-86 接入 Ptilo 点图入口。
4. **NSH-87 做最终验收**：每个合入节点都要跑一次 NSH-82 的对比，出现回归即打回。

### 与旧卡的关系

- `NSH-61`：路线改为 Rust 视口 + TSX 控件，由本卡及 NSH-84 / NSH-85 接管。
- `NSH-70`：其中「多层 `<Image>` 合成主画面」被本决策取代；局部高清裁剪、`crisp`、防串色等内容并入 NSH-83 / NSH-84。
- `NSH-72` #1 #2：并入 NSH-83 / NSH-84。
- `NSH-71`：Reader 相关场景由 NSH-87 接管；20 万索引与图库滚动仍归 NSH-71 / NSH-69。
- `NSH-62`（图片详情侧栏）、`NSH-63`（Skwir 点击打开）：改为挂在新 Reader Facade 上，不另起实现。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 NSH-82 … NSH-87 全部 Done，且 NSH-87 报告中所有操作对 Rosier 均判定为「不回归」。
- [ ] #2 macOS 实机：在 NSH Ptilo 中点击图片可进入新 Reader，返回后恢复原列表位置。Android 实机同样验证一次（性能指标以 macOS 对标 Rosier 为准，Android 记录数据并与 Flutter 版对比）。
- [ ] #3 `git -C vendor/rossi/vendor/rosier status --short` 为空；`cargo tree -p rossi-reader-engine` 不含 `gpui` / `nsh-core` / `flutter_rust_bridge` / `libmpv`。
- [ ] #4 `nsh/workbench/App.tsx` 不超过 600 行，Reader 代码只位于 `nsh/packages/reader-kit/`、`nsh/packages/venire-ui/` 与 Rust crate 内。
- [ ] #5 决策文档状态更新为「已采纳」，并在 `nsh/migration/handoffs/` 追加交接记录。
<!-- AC:END -->
