# ptilo-agent-bookmarks Specification

## ADDED Requirements

### Requirement: 跨站点统一收藏操作单一真源
系统 SHALL 在纯 Rust `ptilo-engine` 中统一提供 Pixiv、Booru 与 Pawchive 收藏的查询、检视、远端收藏/收藏标签维护与本地组织标签叠加能力，使 CLI、Flutter 与 CMP 消费同一套 Core。Pixiv `illust_bookmark_add` SHALL 使用重复 `tags[]` 表单字段传递收藏标签。

#### Scenario: Pixiv 收藏标签正确编码与迁移
- **WHEN** 调用 Rust Core 为 Pixiv 插画添加带多个标签（含空格标签）的收藏，或执行收藏标签重命名/删除迁移
- **THEN** 请求 SHALL 将每个非空标签编码为独立 `tags[]` 表单项，并在重命名/删除写回前实时读取最新 `detail_tags` 保留其余现有标签

#### Scenario: 非 Pixiv 站点本地组织标签隔离
- **WHEN** 对 Danbooru 或 Pawchive 收藏作品添加或删除本地组织标签
- **THEN** 系统 SHALL 将其持久化于 `bookmark_local_tags`，同时完整保留作品原有的远端 `raw_tag` 列表不被覆盖

### Requirement: 远端原始标签守卫
系统 SHALL 禁止将中文展示译名或未消歧别名直接作为远端 API 的标签参数写回远端；Booru 与 Pawchive 远端标签写操作或查询映射 SHALL 强制解析为对应站点合法的 `raw_tag` 或 `canonical_tag`，Pixiv 远端收藏标签默认 `strict_raw` 且仅在显式授权模式时允许写入展示译名。

#### Scenario: 中文译名或歧义词被阻断直写远端
- **WHEN** Agent 计划在 `strict_raw` 或 `resolve_to_canonical` 模式下提交未映射的中文译名或命中多个候选的歧义标签到远端
- **THEN** 系统 SHALL 在计划中将其标为 `UNRESOLVED` 或 `AMBIGUOUS` 并递增 `unresolvedCount`，后续 `apply` 调用 SHALL 拒绝执行任何远端写入

### Requirement: Agent 两阶段安全执行与可逆审计
Agent 收藏批量整理 SHALL 强制经由 `Plan (Dry-Run) -> Apply (Confirm)` 两阶段执行，记录存储于 `ptilo_agent_ops.db`。`Apply` SHALL 校验用户确认标志、计划 SHA-256 哈希、`idempotencyKey` 与计划 TTL，写前实时校验目标状态并保存 `before_state_json`，支持幂等跳过、部分失败重跑及基于前镜像的回滚。

#### Scenario: 幂等键防重复写入与篡改校验
- **WHEN** 以相同 `idempotencyKey` 重放已执行的计划，或传入与持久化计划不一致的 `expectedPlanHash`、未设置 `confirmedByUser=true`
- **THEN** 重复提交 SHALL 直接返回原执行摘要且不再发起远端写请求；哈希不匹配或未确认时 SHALL 直接拒绝执行

#### Scenario: 乐观校验拦截并发漂移与部分失败重跑恢复
- **WHEN** 执行 Pixiv 远端更新前检测到作品公开/私密 `restrict` 已与计划不一致，或批量执行中途发生网络失败
- **THEN** 系统 SHALL 标记该项失败并保留其余项及前镜像快照，使后续 `retry` 仅重跑未成功项，且 `rollback` 可按逆序恢复已成功修改的条目
