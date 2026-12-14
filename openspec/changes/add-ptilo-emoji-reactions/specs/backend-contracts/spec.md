## ADDED Requirements

### Requirement: Emoji Reaction 与保存视图能力 Rust-only 路由契约
系统 SHALL 将 `reactions` 与 `saved_views` 前缀纳入 `PtiloBackendRoutingConfig.singleRustFirst` 的 Rust 能力集合与 `rustOnlyCapabilityPrefixes`，经 FRB 2.12.0 生成绑定直接路由至 Rust 后端，失败时 SHALL NOT 静默回退至 Kotlin 兼容数据库。

#### Scenario: Rust-only 路由与失败透传
- **WHEN** 客户端调用任意 `reactions.*` 或 `saved_views.*` RPC 方法
- **THEN** 路由器 SHALL 经 FRB 2.12.0 将调用派发至 Rust 后端；若 Rust 后端返回错误，路由器 SHALL 直接向上报告失败，SHALL NOT 静默重放或回退到 Kotlin 通道
