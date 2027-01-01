---
id: NSH-124
title: Crux 子应用组合、按域版本订阅与 Rust 状态契约自动生成
status: In Progress
assignee:
  - '@codex'
created_date: '2027-01-01T21:18:05Z'
labels:
  - crux
  - architecture
  - nshm
dependencies: []
references:
  - docs/adr/0028-crux-framework-agnostic-rust-state-core.md
priority: high
ordinal: 123000
workflow_history:
  - at: '2027-01-01T21:18:05Z'
    status: In Progress
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
统一入口已超过 1000 行，Rust 与 TS 的画师投影也发生漂移。保留同一 Crux Core、三路副作用和既有 JSON ABI，减少每次扩展涉及的共享文件与跨端全量传输。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [ ] #1 领域更新及副作用由子应用处理，声明式装配生成根事件、模型、视图和分发，保留跨域协调与既有序列化契约。
- [ ] #2 Rust 维护分域版本，nshm 与 TS 实际消费增量投影，兼容完整快照及旧订阅，覆盖跨域、错误与空操作。
- [ ] #3 从 Rust 契约生成只读 TS 类型和初始投影，接入桥接及领域适配器，提供可复现的漂移校验。
- [ ] #4 通过无界面核心、桥接、TS 和增量体积检查，同步 ADR、AGENTS.md、venire-dev 和验收证据。
<!-- AC:END -->
