# backend-contracts Delta Specification

## ADDED Requirements

### Requirement: 本地画单分组 Rust-only 契约
系统 SHALL 将 `curation.groups.*`、`curation.folders.*`、`curation.items.*` 与 `curation.work.memberships` 作为 Rust 优先且 Rust-only 的后端能力暴露，禁止在 Dart 或 Kotlin 适配层另建平行画单存储、去重或排序逻辑。

#### Scenario: 调用本地画单 RPC
- **WHEN** 客户端调用任一 `curation.*` 方法
- **THEN** 请求 SHALL 直接路由至 Rust `ptilo-engine` 执行并返回统一结构化信封
