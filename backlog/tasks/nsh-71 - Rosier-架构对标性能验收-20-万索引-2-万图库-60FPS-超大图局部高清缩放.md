---
id: NSH-71
title: Rosier 架构对标性能验收（20 万索引 + 2 万图库 60FPS + 超大图局部高清缩放）
status: To Do
assignee: []
created_date: '2026-12-28 16:20'
updated_date: '2026-12-28 16:20'
labels:
  - nsh
  - rossi
  - rosier
  - benchmark
  - performance
  - p1
dependencies:
  - NSH-64
  - NSH-69
  - NSH-70
priority: medium
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
在 `NSH-64`（超高清图与大压缩包基准）的基础上，补充与 Rosier 整套管线同维度的 NSH + `rosier_backend`/`wulfperl` 专项性能验收，量化验证桌面（NSH GPUI Backend）与 Android 端收益，避免将单一框架渲染指标与全链路管线表现混为一谈：

1. **大目录索引基线**：200,000 条目固定目录（含嵌套子目录与压缩包）冷/热索引耗时（ms）与内存峰值（对标 Rosier 0.23 s 级思路，记录本机硬件、commit、样本量）。
2. **20,000+ 缩略图虚拟化滚动**：在 NSH `List` + `NSH-69` 轻重线程池下测试连续快速滚动帧率（目标桌面 60 FPS）、PageDown 离屏任务取消延迟、缩略图缓存内存峰值（<= 96 MB 默认预算 / <= 24 MB 省内存档）。
3. **超高清图缩放与翻页**：结合 `NSH-70` 局部高清裁剪管线，记录 8K+ 原图 100% -> 200% -> 400% 缩放与平移的局部细节出图延迟（p50 / p95）与峰值内存，对比整图放大路径。
4. **边界与不变量复核**：确认 `vendor/rossi/vendor/rosier` 保持 100% 只读零修改，Rossi 文件管理器仍为文件操作与 source identity 唯一所有者，且无 `gpui`/`libmpv` 依赖渗入统一后端 crate。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 产出可复现基准脚本与实测记录（含设备、系统、commit、样本规格、冷/热缓存耗时、FPS、p50/p95 与内存峰值）。
- [ ] #2 20,000+ 图库滚动、200,000 条目索引、8K+ 局部高清缩放三项核心场景均达到预定性能与内存预算目标，或在报告中明确列出剩余瓶颈与跟进项。
- [ ] #3 `cargo tree -p rosier_backend` 保持零 `gpui`/`libmpv`/Flutter 依赖，`git -C vendor/rossi/vendor/rosier status --short` 为空。
<!-- AC:END -->


> **2026-12-29 路线更新**：Reader 改为「Rust `nsh-gpu` 视口 + TSX Rossi 顶栏底栏」，以 Rosier 性能为硬门槛，见 `backlog/decisions/nsh-reader-rust-gpu-viewport-rosier-parity.md` 与 NSH-81（总控）… NSH-87。本卡与之冲突的条目（纯 TSX 实现 / 多层 `<Image>` 主画面）以新卡为准，其余内容已并入 NSH-83 / NSH-84 / NSH-85 / NSH-87。
