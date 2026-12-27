# backend-contracts Specification

## ADDED Requirements

### Requirement: 词典与 Agent 收藏 Rust 单一真源路由
系统 SHALL 将 `dictionary.*`、`agent_ops.*` 与 `bookmarks.*` 划入 `PtiloBackendRoutingConfig.singleRustFirst` 的 Rust 优先且 Rust-only 路由前缀集合，SHALL NOT 在失败后回退 Kotlin；同时 `source.capabilities` 返回的 `bookmark.remoteSync` 标志 SHALL 与 Rust 远端收藏实现保持一致。

#### Scenario: 路由词典与 Agent 收藏命令到 Rust 后端
- **WHEN** Flutter 或适配层通过 `PtiloBackendRouter` 调用 `dictionary.*`、`agent_ops.*` 或 `bookmarks.*` 方法
- **THEN** 路由器 SHALL 仅经 FRB 生成绑定派发至 Rust 后端，失败时直接返回错误而 SHALL NOT 回退到 Kotlin 通道

#### Scenario: 站点能力矩阵如实反映远端收藏支持
- **WHEN** 查询 `source.capabilities`
- **THEN** Danbooru、e621、Pawchive 与 CreatorArchive 的 `bookmark.remoteSync` SHALL 为 `true`，仅本地收藏站点 SHALL 为 `false`
