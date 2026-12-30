---
id: NSH-44
title: Crux venire_state_core 统一业务状态运行时接入 NSH（嵌入式同进程运行时）
status: Done
assignee:
  - '@neon-nsh44'
created_date: '2026-12-28 18:04'
updated_date: '2026-12-31 08:30'
labels:
  - rust-first
  - crux
  - state-core
  - nsh
  - flutter-compat
  - p0
dependencies:
  - NSH-43
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
基于已有 `core/venire_state_core`（ADR-0028：`Event → Model → Effect → ViewModel`）接入嵌入式同进程 Crux 运行时至 NSH，统一承载以下业务域状态，避免在 NSH TSX 重复实现业务状态机：

- `AccountSyncState`（账号、切换隔离、同步状态）
- `LibraryGuardState`（Keep、Bookmark、Mute）
- `DownloadQueueState`（下载任务状态机）
- `NovelProgressState`（小说阅读进度）
- `ArtistWorkspaceState`（画师工作区状态）

### 强约束
- **同进程嵌入式运行时**：通过 Tokio + Rust Core 直接调用，禁止额外起独立 HTTP 服务或不必要的全量瀑布流 JSON 序列化。
- **保留视觉状态在前端**：Popover 开关、悬停态、滚动位置、未提交输入、动画进度留在 NSH，不跨 FFI。
- **必须保持与老版 Flutter 完全兼容**：既有 Flutter 控制器/接口保持可用，共享同一套 `venire_state_core` 事件与 ViewModel 契约。
- **独立提交**：本任务单独拆分提交，不与其他页面 UI 改动混合。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 NSH 侧建立薄订阅桥接，可将 `SetBookmark` / `ToggleKeep` / 账号切换等事件分发至 `venire_state_core` 并按 `revision` 增量更新 UI。
- [x] #2 保留 `VenireViewModel` 轻量投影设计，不向前端全量序列化作品瀑布流。
- [x] #3 前端视觉瞬态（Popover、hover、scroll、动画进度、未提交输入）明确不进 Rust。
- [x] #4 `cargo test -p venire_state_core` 与 NSH 桥接测试通过，旧版 Flutter 兼容无回归。
<!-- AC:END -->
