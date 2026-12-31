---
id: NSH-108
title: '[总控] Rossi Dart 层业务逻辑全面下沉 Rust（Crux 管理状态与副作用，NSH 纯绘制层）'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - architecture
  - epic
milestone: m-2
dependencies:
  - NSH-91
  - NSH-92
references:
  - docs/adr/0028-crux-framework-agnostic-rust-state-core.md
  - core/venire_state_core/src/app.rs
  - core/venire_state_core/src/effect.rs
  - nsh/workbench/ext/venire-state-nshm/src/lib.rs
  - nsh/workbench/ext/venire-breeze-ffi/src/bookshelf.rs
  - vendor/rossi/lib/
priority: high
ordinal: 108000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
针对 `vendor/rossi/lib/` 中所有原本写在 Flutter/Dart 层导致 NSH 无法直接复用的业务逻辑（典型如 `FavoriteTagMatcher` / `FavoriteArtistMatcher`），建立统一的 **Rust + Crux（ADR-0028）** 迁移规范与拆分 Backlog，彻底收敛「业务状态与副作用在 Rust，UI 绘制在 NSH」的架构边界。

### 统一架构规范（所有子卡强制遵守）
1. **Crux 单一真相源（`core/venire_state_core`）**
   - 所有业务状态、匹配/过滤规则、聚合统计、菜单解析、队列调度与同步编排，必须建模为 `VenireEvent` → `VenireModel` → `Revisioned<VenireViewModel>` + `VenireEffect`。
   - 保持 `VenireApp` 100% UI 框架无关（零 Flutter / NSH / GPUI 依赖），所有领域规则必须具备纯 Rust 单元测试。
2. **三通道 Effect 严格隔离（`core/venire_state_core/src/effect.rs`）**
   - `VenireEffect::Host(HostOperation)`：Rust 进程内副作用（SQLite / `breeze-core` / QJS / 文件系统 / HTTP / ONNX / OCR），由 Rust 宿主执行并回传 `HostAck`，**绝不跨 FFI 往返**。
   - `VenireEffect::OpaqueShell(OpaqueShellOperation)`：`Parked` 通道，仅用于 GPU 纹理句柄、原生视口等不可序列化句柄。
   - `VenireEffect::Render` & `VenireEffect::ShellBridge(ShellBridgeOperation)`：`Serialized` 通道，通过 `venire-state-nshm` 向 NSH 推送精简 `ViewModel` 快照与少量壳层指令（Toast、确认弹窗、原生 WebView 登录等）。
3. **NSH 严格薄绘制层（Zero Business Logic in TSX）**
   - NSH（TSX/GPUI）仅负责：订阅 `ViewModel` 渲染界面、将交互翻译为 `VenireEvent` 派发、响应 `ShellBridgeOperation`。
   - 禁止在 NSH TSX 中重新实现 Dart 业务规则，并逐步收口 `venire-breeze-ffi` 中绕过 Crux 的临时直连旁路（`rossi.highlights`、`rossi_shelf.rs`、`updates.rs`、`rossi_download.rs`、`sync_ops.rs`）。
4. **性能护栏（ADR-0028）**
   - `ViewModel` 严禁塞入整库大列表或图片字节；分页数据与大对象通过游标/句柄按需投影。

### 子任务拓扑
- **P0** `NSH-109`：卡片角标、标签翻译、受限源与内容过滤规则下沉（含补齐 `rossi_highlights.rs` 与原版差异）
- **P1** `NSH-110`：书架与工作台域 — 文件夹管理、历史洞察聚合、本地导入导出、元数据编辑与上下文菜单引擎
- **P1** `NSH-111`：插件与发现域 — 云端更新、字节码缓存、动态筛选 Schema、网页登录桥与追更订阅巡检
- **P1** `NSH-113`：阅读器会话域 — 单书全量偏好、跨书导航、自动裁边/手势策略与 OCR/超分/视频编排状态纳管（联动 `NSH-98` / `NSH-99` / `NSH-100`）
- **P2** `NSH-112`：下载队列域 — 任务调度器、哈希资产库、章节多键匹配与阅读活跃让路闸门
- **P2** `NSH-114`：同步与配置域 — 字段级 LWW 时间戳合并、工作台布局同步、插件同步合并与整库备份恢复

### 明确不迁移范围（遵循 NSH-91 架构决策）
- `vendor/rossi/lib/network/server/`（`breeze-server` 远程服务端模式）— 已在 `NSH-91` 决策中移除。
- `vendor/rossi/lib/object_box/migration/`（ObjectBox 历史迁移脚本）— 已在 `NSH-91` 决策中剔除。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 `NSH-109` ~ `NSH-114` 全部按 Crux（`VenireEvent` / `VenireModel` / `VenireViewModel` / `VenireEffect`）规范落地，并通过 `cargo test -p venire_state_core`（91 passed）与 `venire-state-nshm`（14 passed）往返测试。
- [x] #2 `venire-state-nshm` 已暴露 `StateFacade::rossi_query` 与全部 6 个 Rossi Crux 域的 `dispatch`/`subscribe`/`get_view_model` 投影，NSH Rossi 页面可直接消费。
- [x] #3 `NSH-98`（OCR）、`NSH-99`（超分上色）、`NSH-100`（视频页）的上层编排状态（含 epoch 隔离、超分 1.1x/48MP 条件策略、翻页停播）已收口至 `rossi_reader_session` Crux 域统一管理。
<!-- AC:END -->

## Implementation Notes
- 已在 `core/venire_state_core/src/domain/` 落地全部 6 个 Rossi Crux 域（`rossi_policy.rs`、`rossi_shelf.rs`、`rossi_plugins.rs`、`rossi_download.rs`、`rossi_reader_session.rs`、`rossi_sync_config.rs`）并补齐 `rossi_highlights.rs`。
- 已接入 `VenireApp`（`app.rs`）、`HostOperation` / `ShellBridgeOperation`（`effect.rs`）及 `nsh/workbench/ext/venire-state-nshm/src/{lib,rossi}.rs`。
- 全部改动文件均 `<= 1000` 物理行；`cargo test --manifest-path core/venire_state_core/Cargo.toml`（91 passed, 0 failed）与 `cargo test --manifest-path nsh/workbench/ext/venire-state-nshm/Cargo.toml`（14 passed, 0 failed）均零警告通过。
