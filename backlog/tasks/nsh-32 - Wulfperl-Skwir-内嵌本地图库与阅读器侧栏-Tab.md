---
id: NSH-32
title: '[Feature] Wulfperl / Skwir 内嵌本地图库与阅读器作为侧栏 Tab'
status: Done
assignee:
  - '@coordinator'
created_date: '2026-12-27T15:10:00Z'
updated_date: '2026-12-27T15:52:00Z'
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
  - nsh/workbench/ext/venire-wulfperl-ffi/
  - nsh/workbench/ext/venire-wulfperl-native/
priority: high
ordinal: 32000
workflow_history:
  - at: '2026-12-27T15:10:00Z'
    status: To Do
  - at: '2026-12-27T15:10:00Z'
    status: In Progress
  - at: '2026-12-27T15:52:00Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Venire 原生 Rust `wulfperl`（本地文件树 / 散图文件夹 / CBZ / ZIP / CBR / RAR 直读解码）与 `skwir`（`skwir-core` / `skwir-plugin-tagspaces` / `skwir-plugin-name-tags` 本地标签索引与侧栏筛选）直接内嵌到 NSH 主壳（`nsh/workbench/App.tsx`）中，作为一个独立的侧栏 Tab（`Wulfperl`）。

### 已落地架构
1. **预编译 FFI 共享库 + 轻量 dlopen NSH 原生桥接**：
   - `nsh/workbench/ext/venire-wulfperl-ffi/`：编译为 `libvenire_wulfperl_ffi.dylib`（输出至 `/Volumes/BOX/nsh-target/debug/`），直接复用 `vendor/rossi/rust/wulfperl`（`default-features = false`）与 `skwir-core` / `skwir-plugin-tagspaces` / `skwir-plugin-name-tags`，提供 `available_roots`、`list_directory`、`tag_index`、`edit_tag`、`open_source`、`render_page` 六组 JSON-RPC 能力。
   - `nsh/workbench/ext/venire-wulfperl-native/`：仅依赖 `libc` + `nsh-core`（与 `venire-ptilo-native` 同构），通过 `dlopen`/`dlsym` + `nsh_core::prelude::blocking` 动态加载 `libvenire_wulfperl_ffi.dylib`，避免 `nsh dev` / `nsh test` 每次重编 250+ 依赖 crate。
2. **TypeScript 桥接与内嵌 UI**：
   - `nsh/workbench/src/wulfperlBackend.ts`：封装 `WulfperlBridge` 的类型化接口。
   - `nsh/workbench/WulfperlSkwirTabView.tsx`：提供跨平台卷/常用目录切换、Skwir 本地标签分面筛选、网格/列表浏览与内嵌 Wulfperl 阅读器（单页/双页切换、翻页、页码条、实时打标签与明暗主题适配）。
3. **侧栏与导航集成**：
   - 在 `nsh/workbench/App.tsx` 的 `VenireSidebar`（`DESTINATIONS`）、`PtiloExpressiveSlimRail` 与移动端 `VenireEnergyFloatingDock` 中均新增 `Wulfperl` Tab。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 新增 `nsh/workbench/ext/venire-wulfperl-ffi`（预编译 `libvenire_wulfperl_ffi.dylib`）与轻量 `nsh/workbench/ext/venire-wulfperl-native`（`dlopen` 桥接）并注册到 `nsh/workbench/nsh.json`，通过 `cargo test` 验证根目录枚举、CBZ 归档解码与动态库加载（`venire-wulfperl-ffi`: 2 passed；`venire-wulfperl-native`: 1 passed）
- [x] #2 新增 `nsh/workbench/src/wulfperlBackend.ts` 与 `nsh/workbench/WulfperlSkwirTabView.tsx`，支持本地目录/归档浏览、Skwir 标签分面筛选、内嵌 Wulfperl 阅读器翻页与明暗主题适配
- [x] #3 在 `nsh/workbench/App.tsx` 侧栏（`VenireSidebar`、`PtiloExpressiveSlimRail` 与移动端 Dock）集成 `Wulfperl` Tab，不破坏原有 Ptilo 页面与交互
- [x] #4 `App.test.tsx` 新增 Wulfperl / Skwir 侧栏 Tab 切换与内嵌 CBZ 阅读器测试，并通过 `nsh check App.tsx`（原生模块与新增 TSX 零报错）与 `nsh test App.test.tsx`（`4 passed, 0 failed` in `3.5s`）验证
<!-- AC:END -->
