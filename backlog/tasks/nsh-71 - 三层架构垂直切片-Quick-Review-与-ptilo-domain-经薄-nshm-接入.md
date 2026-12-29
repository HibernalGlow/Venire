---
id: NSH-71
title: 三层架构垂直切片：Quick Review 与 ptilo-domain 经薄 nshm 接入（零逐帧 RPC 规范落地）
status: To Do
assignee: []
created_date: '2026-12-29 00:05'
updated_date: '2026-12-29 00:05'
labels:
  - rust-first
  - nshm
  - quick-review
  - ptilo
  - architecture
  - p0
dependencies:
  - NSH-43
  - NSH-44
  - NSH-54
  - NSH-60
priority: high
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Ptilo 的 `Quick Review` 作为三层架构（`Framework-independent Rust Core → Thin NSHM Adapter → TSX UI`）的首个端到端垂直切片，直接复用仓内已有 Rust Core 而不在 TSX 侧重造状态机与算法：

1. **复用既有无框架 Rust Core**：
   - `core/ptilo_rust/crates/ptilo-engine/src/quick_review_store.rs` & `quick_review_sources.rs`（批次生成、已读判断、撤销、历史、进度、持久化）
   - `core/ptilo_rust/crates/ptilo-domain/src/layout.rs` & `filter.rs`（WidgetBoard 布局打包/尺寸排序与作品筛选规则）
   - 保持上述 Core 零 `nsh-core` / `gpui` / `flutter_rust_bridge` 依赖。
2. **薄 `nshm` 适配层**：
   - 基于 `#[module]` / `#[class]` 暴露会话生命周期与类型化 `Command / Snapshot / Event` Facade（由 NSH 自动生成 `.d.ts`，禁止新增手写 JSON-RPC 或 `*.gen.ts`）。
   - 将 Rust Snapshot 映射为 NSH 响应式 `Signal`，杜绝前后端双重状态真相。
3. **严格交互性能边界（零逐帧 RPC）**：
   - 连续卡片滑动、Control Dial 轮盘拖拽、弹簧回弹全部在 TSX / NSH UI 线程本地响应；手势松手确认后仅发送一次 `Command` 给 Rust 校验并持久化。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 `ptilo-domain` / `ptilo-engine`（Quick Review、layout、filter）保持零 `nsh-core` / `gpui` / `frb` 依赖，老版 Flutter 兼容不受影响
- [ ] #2 落地薄 `nshm` 适配层并自动生成 TSX 类型声明，暴露 `create_session / snapshot / dispatch(Command) / subscribe / close`
- [ ] #3 `nsh/packages/venire-ui/src/components/quick_review/` 接入 `nshm` 快照与命令，连续拖拽/动画零逐帧跨桥调用
- [ ] #4 补齐 Rust 单测与 NSH TSX 集成测试，验证批次切换、撤销/重做、轮盘动作持久化与同一 `~/.freya/` 目录兼容
<!-- AC:END -->
