---
id: NSH-32
title: '[Feature] Wulfperl / Skwir 内嵌本地图库与阅读器作为侧栏 Tab'
status: Done
assignee:
  - '@coordinator'
created_date: '2026-12-27T15:10:00Z'
updated_date: '2026-12-28T03:05:00Z'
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
  - nsh/workbench/WulfperlSkwirNative.test.tsx
  - nsh/workbench/src/wulfperlBackend.ts
  - nsh/workbench/ext/venire-wulfperl-ffi/
  - nsh/workbench/ext/venire-wulfperl-native/
  - nsh/workbench/ext/venire-skwir-native/
  - nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png
priority: high
ordinal: 32000
workflow_history:
  - at: '2026-12-27T15:10:00Z'
    status: To Do
  - at: '2026-12-27T15:10:00Z'
    status: In Progress
  - at: '2026-12-27T15:52:00Z'
    status: Done
  - at: '2026-12-27T18:22:29Z'
    status: In Progress
  - at: '2026-12-28T03:05:00Z'
    status: Done
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->

### Reopened scope — native Skwir workbench integration (Completed)

按用户纠偏，Wulfperl / Skwir 侧栏 Tab 已接入原版 Skwir macOS 原生 `NSView`（`dev.venire/skwir`，经 `nsh/workbench/ext/venire-skwir-native` 动态加载 `libvenire_skwir_view.dylib`）：
- **全宽原生挂载（无重复侧栏）**：macOS 且 `SkwirNative.available()` 时隐藏 TSX 侧栏，原版 Skwir `NSView`（自带侧栏、面包屑、视图切换、分屏/属性/预览与状态栏）直接占满整个主内容区；顶部保留 38px 紧凑切换条，支持一键切回「Wulfperl 阅读器」（保留 CBZ/ZIP/CBR/RAR 直读与非 macOS 跨平台回退）。
- **真机验收**：`nsh test --offline WulfperlSkwirNative.test.tsx`（1/1）、`nsh test --offline --target macos WulfperlSkwirNative.test.tsx`（1/1，状态 `原版 NSView · ready`）与 `App.test.tsx` Wulfperl Tab 用例通过，真实运行截图落盘于 `nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`。

### 已落地架构
1. **原版 Skwir macOS 原生 `NSView` 嵌入**：
   - `nsh/workbench/ext/venire-skwir-native/`：通过 `#[nsh_core::prelude::native_components(macos)]` 注册 `dev.venire/skwir`，动态加载 `libvenire_skwir_view.dylib`（按 `VENIRE_SKWIR_DYLIB` → App bundle `Contents/Frameworks` → 本地构建路径解析，不入库大二进制），完成 `CAMetalLayer` 直绘、wake 回调驱动、主题 JSON 调色板同步与 focus/drop 生命周期。
2. **预编译 FFI 共享库 + 轻量 dlopen NSH 原生桥接（Wulfperl 阅读器与非 macOS 回退）**：
   - `nsh/workbench/ext/venire-wulfperl-ffi/`：编译为 `libvenire_wulfperl_ffi.dylib`（输出至 `/Volumes/BOX/nsh-target/debug/`），直接复用 `vendor/rossi/rust/wulfperl`（`default-features = false`）与 `skwir-core` / `skwir-plugin-tagspaces` / `skwir-plugin-name-tags`，提供 `available_roots`、`list_directory`、`tag_index`、`edit_tag`、`open_source`、`render_page` 六组 JSON-RPC 能力。
   - `nsh/workbench/ext/venire-wulfperl-native/`：仅依赖 `libc` + `nsh-core`（与 `venire-ptilo-native` 同构），通过 `dlopen`/`dlsym` + `nsh_core::prelude::blocking` 动态加载 `libvenire_wulfperl_ffi.dylib`，避免 `nsh dev` / `nsh test` 每次重编 250+ 依赖 crate。
3. **侧栏与导航集成**：
   - 在 `nsh/workbench/App.tsx` 的 `VenireSidebar`（`DESTINATIONS`）、`PtiloExpressiveSlimRail` 与移动端 `VenireEnergyFloatingDock` 中均新增 `Wulfperl` Tab。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 新增 `nsh/workbench/ext/venire-wulfperl-ffi`（预编译 `libvenire_wulfperl_ffi.dylib`）与轻量 `nsh/workbench/ext/venire-wulfperl-native`（`dlopen` 桥接）并注册到 `nsh/workbench/nsh.json`，通过 `cargo test` 验证根目录枚举、CBZ 归档解码与动态库加载（`venire-wulfperl-ffi`: 2 passed；`venire-wulfperl-native`: 1 passed）
- [x] #2 新增 `nsh/workbench/src/wulfperlBackend.ts` 与 `nsh/workbench/WulfperlSkwirTabView.tsx`，支持本地目录/归档浏览、Skwir 标签分面筛选、内嵌 Wulfperl 阅读器翻页与明暗主题适配
- [x] #3 在 `nsh/workbench/App.tsx` 侧栏（`VenireSidebar`、`PtiloExpressiveSlimRail` 与移动端 Dock）集成 `Wulfperl` Tab，不破坏原有 Ptilo 页面与交互
- [x] #4 `App.test.tsx` 新增 Wulfperl / Skwir 侧栏 Tab 切换与内嵌 CBZ 阅读器测试，并通过 `nsh check App.tsx`（原生模块与新增 TSX 零报错）与 `nsh test App.test.tsx`（`4 passed, 0 failed` in `3.5s`）验证
- [x] #5 将探针的 `dev.venire/skwir` 原生组件接入生产 `nsh/workbench` 与 `WulfperlSkwirTabView.tsx`，解决应用内 dylib 定位/打包、路径和主题等 command 映射及事件/wake/focus 生命周期；原生模式下隐藏重复 TSX 侧栏实现全宽原生内嵌，同时保留 Wulfperl 现有阅读能力及非 macOS 回退。`nsh test --offline WulfperlSkwirNative.test.tsx`（1/1）与 `nsh test --offline --target macos WulfperlSkwirNative.test.tsx`（1/1）通过，真机截图已更新至 `nsh/migration/screenshots/nsh_latest/assembled_demo_wulfperl_native_desktop.png`，库二进制未入库。
<!-- AC:END -->
