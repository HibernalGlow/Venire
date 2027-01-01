---
id: NSH-124
title: Crux 子应用组合、按域版本订阅与 Rust 状态契约自动生成
status: Done
assignee:
  - '@codex'
created_date: '2027-01-01T21:18:05Z'
updated_date: '2027-01-01T21:40:56Z'
field_updated_at:
  status: '2027-01-01T21:40:56.631Z'
  content: '2027-01-01T21:40:56.632Z'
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
  - at: '2027-01-01T21:40:56Z'
    from: In Progress
    status: Done
    checked: {ac: [1, 2, 3, 4]}
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
统一入口已超过 1000 行，Rust 与 TS 的画师投影也发生漂移。保留同一 Crux Core、三路副作用和既有 JSON ABI，减少每次扩展涉及的共享文件与跨端全量传输。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 领域更新及副作用由子应用处理，声明式装配生成根事件、模型、视图和分发，保留跨域协调与既有序列化契约。
- [x] #2 Rust 维护分域版本，nshm 与 TS 实际消费增量投影，兼容完整快照及旧订阅，覆盖跨域、错误与空操作。
- [x] #3 从 Rust 契约生成只读 TS 类型和初始投影，接入桥接及领域适配器，提供可复现的漂移校验。
- [x] #4 通过无界面核心、桥接、TS 和增量体积检查，同步 ADR、AGENTS.md、venire-dev 和验收证据。
<!-- AC:END -->

## Implementation Notes

<!-- SECTION:NOTES:BEGIN -->
2027-01-02 无界面验收
- core/venire_state_core/src/app.rs 从 1007 行降至 208 行。19 个子应用使用 compose! 注册，根层负责跨域协调和回执。RuntimeApp 共享唯一模型，避免双执行和序列化路径漂移。保留 Buffer、Parked、Serialized 路由。
- subscribe_delta 与 get_domain 已由 TS 消费。新游标是运行时代次和版本组成的字符串。客户端按域更新，保留旧 subscribe 与 get_view_model。state_delta 实测画师操作响应 267 字节，完整快照 6629 字节，此数据仅代表该样本。
- 三组 Cargo 测试通过，venire_state_core 276 项、venire_bubbles_core 11 项、venire-state-nshm 34 项。domain_deltas、effect_router_tests、state_delta 覆盖跨版本追赶、账号切换、错误恢复、回执、重置和旧订阅。默认核心 cargo tree 未包含 schemars、NSH、GUI、FRB、UniFFI 或 JNI。
- npm --prefix tools/state-contracts ci --ignore-scripts 后运行 npm --prefix tools/state-contracts run check 通过。真实 Rust 样本、8 个 TS 负例、只读声明、初始投影和客户端合并均已验证。校验发现并修复并行新增的 ocr_display_mode 与 trim_threshold 缺失。PR 工作流通过 actionlint，未在远端执行。
- Bun 5 个文件共 26 项通过，nsh/test 由 bun:test 适配。扩大到工作台依赖图的 tsc 仍有 10 个错误，分布在 VenireExpandableSheet、search_tokens、VenireSettingsDisclosure、venire-ui/src/index.ts 和 freyaSharedStore，本次状态桥无诊断。遵守桌面隔离规则，未启动 GUI 或执行 Flutter、Kotlin 端到端验证。
- 同步 ADR-0028、AGENTS.md、venire-dev 及其架构参考。并行会话已将主体代码纳入 2b0f7bba、199294c3 等提交。本轮未执行 Git 提交。
<!-- SECTION:NOTES:END -->

## Final Summary

<!-- SECTION:FINAL_SUMMARY:BEGIN -->
保留 Crux，完成子应用装配、单一运行时模型、按域增量消费和 Rust 到 TS 的生成与漂移检查。验收范围为共享状态架构及无界面契约，不代表 UI 迁移验收。
<!-- SECTION:FINAL_SUMMARY:END -->
