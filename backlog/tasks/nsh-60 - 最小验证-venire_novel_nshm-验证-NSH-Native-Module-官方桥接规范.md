---
id: NSH-60
title: 最小验证：以 venire_novel_nshm 验证 NSH Native Module 官方桥接规范（淘汰 rpc_catalog.py / *.gen.ts）
status: To Do
assignee: []
created_date: '2026-12-28 18:43'
updated_date: '2026-12-28 18:43'
labels:
  - rust-first
  - nshm
  - binding
  - novel-reader
  - poc
  - p0
dependencies:
  - NSH-43
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
确立 Venire 的统一 Rust ↔ NSH 桥接规范，不再混用 UniFFI / ts-rs / Specta / 自定义 `rpc_catalog.py` / `rpc_codegen.dart`：

- **主桥接方案**：**NSH Native Module (`nshm`)** — Rust 单一真源，NSH 直接从 Rust 规格自动生成 TSX 类型声明，支持 Cargo Features 与平台 `targets`（如 Skwir 按宿主/平台条件链接，Android/Ptilo 不链接）。
- **Facade 原则**：不把整个内部 Core 或数据库结构暴露给 TSX，而是暴露稳定面向 UI 的 Facade（如 `dispatch()` / `subscribe()` / `get_view_model()` / `execute()`）。
- **兼容策略**：`core/*` 零 NSH、零 FRB 依赖；旧版 Flutter 继续通过独立 `*_frb` 适配层复用同一套纯 Core。
- **Specta / UniFFI 定位**：仅在确有独立外部 TS 工具/独立 Swift/Kotlin 宿主需求时按需引入，不作为 NSH 主桥接。

### 最小验证目标（PoC）
基于纯 `core/venire_novel_core` 编写薄 `venire_novel_nshm`，仅暴露 **解析（parse）、分页（paginate）、进度（progress）** 三个 API，验证五项指标：
1. TSX 直接获得 NSH 自动生成的完整类型提示（无手写 `.d.ts`）。
2. Rust 异步任务可正常从 TSX 调用并返回结果。
3. Rust 状态更新可持续推送至 TSX。
4. macOS / iOS / Android 同一套接口可编译/接入。
5. 完全不需要 `rpc_catalog.py`、`rpc_codegen.dart` 或手写 `*.gen.ts`。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 完成 `venire_novel_nshm` 最小实现并接入 NSH 构建，暴露 parse / paginate / progress 三个 Facade API。
- [ ] #2 验证 TSX 获得自动生成 TS 声明、异步调用与事件推送均正常工作，零手写 `*.gen.ts`。
- [ ] #3 `core/venire_novel_core` 保持零 NSH / 零 FRB 依赖，旧版 Flutter FRB 兼容不受破坏。
- [ ] #4 本 PoC 验证通过后，更新 `docs/adr/` 或 `backlog/decisions/` 作为 Venire 全部 Rust Core 接入 NSH 的统一规范。
<!-- AC:END -->
