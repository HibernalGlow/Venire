---
id: NSH-69
title: Rosier 缩略图调度与内存预算引擎接入 NSH 图库（轻重线程池 + 可见集重排 + 96MB ThumbCache）
status: To Do
assignee: []
created_date: '2026-12-28 16:20'
updated_date: '2026-12-28 16:20'
labels:
  - nsh
  - rossi
  - rosier
  - wulfperl
  - gallery
  - performance
  - p0
dependencies:
  - NSH-60
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于对只读上游 `vendor/rossi/vendor/rosier`（`v0.23.0` / `8ff696f9`）源码 `src/thumbpool.rs`、`src/thumbcache.rs` 与 `src/ui_browse.rs` 的逐行审计，将 Rosier 图库高性能的核心调度层（纯 Rust、零 GPUI 依赖）沉淀进 `rosier_backend` / `wulfperl`，并通过 `nshm` 接入 NSH `List` 虚拟化图库，避免把解码逻辑塞进 NSH JS/TSX 层：

1. **轻重工作池分离与大文件读闸门（源自 `thumbpool.rs`）**：
   - 将磁盘缓存命中与快速 JPEG 解码留在 Light Worker，将 PNG/TIFF/PDF/压缩包封面等重解码分流至独立的 Heavy Worker（`heavy_workers = light.max(4)`），防止大图阻塞普通缩略图。
   - 复刻 `READ_BUDGET`（默认 512 MB，移动端按低内存档位缩放）并发读闸门，避免多线程同时读入大型 TIFF/PDF 导致 OOM。
2. **按帧可见集重排与滚动取消（源自 `thumbpool.rs::set_wanted` / `ui_browse.rs::want_rows_ahead`）**：
   - NSH `List` 在可见行变化时向 Rust 侧上报当前可见索引与滚动方向，Rust 侧以 `set_wanted` 原子替换待解码队列，对已排队重任务执行 `rerank`/`place` 按新视口排序，并在磁盘读取前丢弃已离屏任务。
   - 静止时预取下方 2 屏 + 上方 1 屏；快速滚动时仅沿滚动方向预取，且严格受缓存容量上限约束，防止“刚解码就被淘汰又重新请求”的抖动。
3. **框架无关的 `ThumbCache<T>` 内存预算与无闪烁缩放（源自 `thumbcache.rs`）**：
   - 复用泛型 `ThumbCache<T>` 设计（96 MB 默认预算 / 24 MB 省内存模式），淘汰最旧离屏项时严格保活 `visible` 与 `ahead` 集合。
   - 缩略图尺寸变化时将屏上旧图标记为 `stale` 原地保留直至新图到达，配合 `epoch` 丢弃过期回调、`remap()` 响应 Rossi 文件管理器增删重命名。
4. **职责边界**：文件增删改、目录所有权与 source identity 仍归 Rossi 文件管理器；只读上游 `vendor/rossi/vendor/rosier` 保持零本地修改。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 在 `rosier_backend` / `wulfperl` 中落地轻重双池调度、`READ_BUDGET` 闸门、`ThumbCache`（96 MB / 24 MB 预算、`visible`+`ahead` 保活、`epoch`/`stale`/`remap`）与方向性预取，并补齐单元测试（与 OpenSpec `integrate-rosier-into-wulfperl` Task 2.3–2.4 对齐）。
- [ ] #2 通过 `nshm` 向 NSH `List` 图库暴露可见窗口上报与缩略图结果回流接口，滚动无新行出现时不触发额外 JS 逻辑，翻页后离屏任务可即时取消且不再回传。
- [ ] #3 20,000+ 条目虚拟化图库连续快速滚动下，缩略图内存占用稳定在预算内，切换 tile 尺寸无白屏闪烁。
<!-- AC:END -->
