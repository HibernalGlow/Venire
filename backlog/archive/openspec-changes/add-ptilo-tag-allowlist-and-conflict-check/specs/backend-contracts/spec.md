# backend-contracts Delta Specification

## ADDED Requirements

### Requirement: 标签白名单与冲突判定 Rust-only 契约
系统 SHALL 将 `mute.allow_tags.*`（`list` / `add` / `update` / `remove`）与 `mute.check_conflicts` 作为 Rust 优先且 Rust-only 的后端能力暴露，禁止在 Dart 或 Kotlin 适配层另建平行白名单存储或冲突判定实现。

#### Scenario: 调用白名单与冲突判定 RPC
- **WHEN** 客户端调用 `mute.allow_tags.*` 或 `mute.check_conflicts`
- **THEN** 请求 SHALL 直接路由至 Rust `ptilo-engine` 执行并返回结构化结果
