---
id: NSH-32
title: '[Feature] Wulfperl / Skwir 内嵌本地图库与阅读器作为侧栏 Tab'
status: In Progress
assignee:
  - '@coordinator'
created_date: '2026-12-27T15:10:00Z'
labels:
  - feature
  - wulfperl
  - skwir
  - sidebar-tab
milestone: m-1
dependencies: []
references:
  - vendor/rossi/rust/wulfperl/
  - nsh/workbench/App.tsx
  - nsh/workbench/nsh.json
  - nsh/workbench/WulfperlSkwirTabView.tsx
  - nsh/workbench/src/wulfperlBackend.ts
  - nsh/workbench/ext/venire-wulfperl-native/
priority: high
ordinal: 32000
workflow_history:
  - at: '2026-12-27T15:10:00Z'
    status: To Do
  - at: '2026-12-27T15:10:00Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Venire 原生 Rust `wulfperl`（本地文件树 / 散图文件夹 / CBZ / ZIP / CBR / RAR 直读解码）与 `skwir`（`skwir-core` / `skwir-plugin-tagspaces` / `skwir-plugin-name-tags` 本地标签索引与侧栏筛选）直接内嵌到 NSH 主壳（`nsh/workbench/App.tsx`）中，作为一个独立的侧栏 Tab（`Wulfperl`）。

### 架构设计
1. **原生 Rust 桥接层（`nsh/workbench/ext/venire-wulfperl-native`）**：
   - 直接复用 `vendor/rossi/rust/wulfperl`（`default-features = false` 避免 C/pkg-config 阻塞，使用 `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target` 隔离编译缓存）。
   - 暴露异步非阻塞 NSH `#[module] WulfperlBridge`（经 `nsh_core::prelude::blocking` 执行文件 I/O 与归档解码）：
     - `available_roots()`：返回跨平台驱动器、`/Volumes/*` 挂载卷、常用用户目录与内置示例归档 `demo.cbz`。
     - `list_directory(path, show_hidden)`：调用 `wulfperl::file_tree::list_directory_with_hidden` + `wulfperl::local_tags::display`，返回自然排序后的目录/归档/媒体条目及每项的 Skwir 标签。
     - `tag_index(root, query, limit)`：调用 `wulfperl::local_tags::{build_tag_index, query_tag_index}`，返回 TagSpaces `.ts/tsi.json` 或实时扫描的标签分面统计。
     - `edit_tag(path, tag, add)`：调用 `wulfperl::local_tags::edit`，支持在 Tab 内直接增删本地文件标签。
     - `open_source(path)` / `render_page(path, page_index, max_width)`：调用 `wulfperl::LocalSource` / `RosierMediaBackend` 打开目录或 CBZ/ZIP/CBR/RAR 归档，按页提取/缓存可读图像并返回 `file://` URI 与尺寸。
2. **TypeScript 桥接与内嵌 UI（`src/wulfperlBackend.ts` + `WulfperlSkwirTabView.tsx`）**：
   - 左侧（桌面端）或顶部抽屉（移动端）提供位置/挂载卷切换与 Skwir 标签分面筛选。
   - 主区支持目录/归档网格浏览、列表视图、关键词/标签过滤，以及一键进入 Wulfperl 内嵌阅读器（单页/双页切换、翻页、页码条、分辨率与标签检视）。
3. **侧栏与导航集成（`nsh/workbench/App.tsx`）**：
   - 在 `VenireSidebar`（`DESTINATIONS`）、`PtiloExpressiveSlimRail` 与移动端 `VenireEnergyFloatingDock` 中新增 `Wulfperl` Tab。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 新增 `nsh/workbench/ext/venire-wulfperl-native` 原生模块并注册到 `nsh/workbench/nsh.json`，复用 `vendor/rossi/rust/wulfperl` 与 Skwir `local_tags`，通过 `cargo test` 验证根目录枚举、目录列表、Skwir 标签与 CBZ 归档解码
- [ ] #2 新增 `nsh/workbench/src/wulfperlBackend.ts` 与 `nsh/workbench/WulfperlSkwirTabView.tsx`，支持本地目录/归档浏览、Skwir 标签分面筛选、内嵌 Wulfperl 阅读器翻页与明暗主题适配
- [ ] #3 在 `nsh/workbench/App.tsx` 侧栏（`VenireSidebar`、`PtiloExpressiveSlimRail` 与移动端 Dock）集成 `Wulfperl` Tab，不破坏原有 Ptilo 页面与交互
- [ ] #4 `App.test.tsx` 新增 Wulfperl / Skwir 侧栏 Tab 切换与内嵌阅读器测试，并通过 `nsh check App.tsx` 与 `nsh test App.test.tsx` 验证
<!-- AC:END -->
