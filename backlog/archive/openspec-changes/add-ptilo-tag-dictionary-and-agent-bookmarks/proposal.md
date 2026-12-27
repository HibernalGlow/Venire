# Ptilo 多站点标签词典与 Agent 收藏管理 Core + CLI（Phase 0–3）

## Why
1. Ptilo 目前在 `ptilo-engine` 中仅有 43 条硬编码 `BOORU_TO_PIXIV_JA` 与 25 条 `ZH_TO_BOORU` 映射，缺少独立、版本化、三层隔离的多站点标签词典与检索底座；Pixiv App API 返回的 `translated_name` 也未持久化复用，Pawchive/Kemono 等 Creator Archive 站点的标签尚未独立建模。
2. 收藏与标签写操作在 Rust 侧存在缺口：`upstream/pixiv-api` 的 `illust_bookmark_add` 将 `tags` 错误拼接为空格字符串而非重复 `tags[]` 表单项；Pixiv 收藏标签读写/列表/迁移仍仅存在于 Kotlin 侧；外站本地收藏缺少统一标签组织层。
3. `source_capabilities.rs` 将所有外部站 `bookmark.remoteSync` 声明为 `false`，与 `remote_actions.rs` 已实现的 Danbooru/e621/Pawchive 远端收藏同步发生漂移。
4. CLI 宿主已具备 `CommandDescriptor` 单一真源，但缺少多站点标签词典查询、用户覆盖维护、跨站收藏检视与带有 Dry-Run / Plan-Apply / 幂等 / 前镜像回滚的安全收藏整理执行引擎。

## What Changes
- **FEATURE / BEHAVIOR / ARCHITECTURE / INTEGRATION**：
  1. 在 `core/freya_core` 新增共享只读词典目录（`.freya/shared/dictionaries/ptilo/`）与项目隔离库路径（`ptilo_tag_user.db`、`ptilo_agent_ops.db`），保持 `ptilo_rust.db` 的 `PRAGMA user_version = 14` 不变。
  2. 新建纯 Rust 框架无关 crate `vendor/ptilo/rust/crates/ptilo-dictionary`，实现多站点命名空间隔离词典、五概念分离模型（`raw_tag` / `canonical_tag` / `aliases` / `translations` / `description`）、FTS5 检索、零信任安全导入器（`ffdkj` Pixiv/Danbooru SQLite、`deepghs/site_tags`、JSONL/PO 补丁）、版本化原子替换与一键回滚。
  3. 在 `ptilo-engine` 接入 `dictionary.*` / `tags.*` RPC，被动沉淀 Pixiv App API `translated_name` 与 Pawchive 观察标签，提供默认关闭的 Pixiv Web `/ajax/tag/info` 与 `venire-translation-core` LLM 在线补充，并补齐 Pixiv 收藏标签读写/迁移与跨站统一收藏操作核心（含修复 `upstream/pixiv-api` `tags[]` 编码与 `source_capabilities.rs` 能力矩阵）。
  4. 在 `ptilo-engine` 落地 `agent_ops` 两阶段安全执行引擎（Plan Dry-Run → Mapping Guard → Apply 确认/幂等/乐观并发/限速/失败重跑/前镜像回滚），并扩展 `venire-cli-core` 与 `ptilo-cli`，使 `ptilo` 与 `venire ptilo` 共用同一套 Core。
  5. 在 `bridges/ptilo_bridge` 登记 `dictionary`、`agent_ops`、`bookmarks` 为 Rust-only 路由前缀，供 FRB/UniFFI 双绑定消费。

## Capabilities

### New Capabilities
- `ptilo-tag-dictionary`：多站点命名空间隔离标签词典、三层物理隔离存储、零信任安全导入与回滚、在线补充与 Pawchive 观察词典契约。
- `ptilo-agent-bookmarks`：跨站点统一收藏管理与 Agent `Plan -> Apply` 两阶段安全执行、译名防回传守卫、幂等与操作审计回滚契约。

### Modified Capabilities
- `shared-data`：增补 Freya 共享词典目录（`.freya/shared/dictionaries/ptilo/`）与项目私有用户词典/审计库路径约定。
- `backend-contracts`：将 `dictionary`、`agent_ops`、`bookmarks` 纳入 Rust-only 优先路由集合，并对齐 `source.capabilities` 的远端收藏同步标志。

## Affected IDs
- 修改既有条目：`data.freya.shared_root`（`shared-data`）、`contract.backend.ptilo_rust_first`（`backend-contracts`）
- 新增条目：`data.ptilo.tag_dictionary_layers`、`feature.ptilo.tag_dictionary_lookup`、`feature.ptilo.tag_dictionary_sync_rollback`、`feature.ptilo.bookmark_unified_ops`、`feature.ptilo.agent_bookmark_plan_apply`、`contract.ptilo.remote_tag_guard`

## Out of Scope
- **MCP 暂时不维护**：本变更不新建 `venire-cli-mcp`，不实现 `mcp serve`，不修改 `vendor/ptilo/mcp/` 与 `parity_and_domain.rs` 中既有 `mcp.list_tools` 列表；但所有新 CLI 命令仍经 `CommandDescriptor` 单一真源声明，保留未来直连能力。
- **Phase 4 UI 与云同步暂缓**：本变更不修改 Flutter / CMP 页面组件，不改动 `venire.DESIGN`，不修改既有云同步快照与 ZIP 备份格式。
- **不批量生成其他 capability**：严格限定于本变更涉及的 4 个 capability，不批量生成迁移账本或其他 ADR 的规格。

## Impact
- 主仓：`core/freya_core`、`core/venire_cli_core`、`cli/venire-cli`、`bridges/ptilo_bridge`、`docs/adr/`、`openspec/`。
- 子模块 `vendor/ptilo`（`venire` 分支）：`upstream/pixiv-api`、`rust/Cargo.toml`、`rust/crates/ptilo-dictionary`、`rust/crates/ptilo-engine`、`rust/crates/ptilo-cli`、`rust/bindings/ptilo-frb`、`rust/bindings/ptilo-uniffi`。
