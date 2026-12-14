# ADR-0030：Ptilo 多站点标签词典三层架构与 Agent 收藏管理 Core

- **状态**：已采纳
- **日期**：2026-12-14
- **关联决策**：[ADR-0003](./0003-per-module-vendor-and-upstream-sync.md)、[ADR-0017](./0017-composable-rust-cli-architecture.md)、[ADR-0018](./0018-ptilo-rustification-and-dual-bindings.md)、[ADR-0023](./0023-freya-dotdir-project-isolated-storage.md)

## 背景与动机

1. Ptilo 需要覆盖 Pixiv、Booru（Danbooru / Gelbooru / e621 / Moebooru 等）与 Creator Archive（Pawchive / Kemono / Coomer）的统一中文标签展示与多语检索，同时为 CLI 与未来 Agent 工作流提供安全、可预览、可审计、可回滚的收藏管理能力。
2. 既有 `ptilo-engine` 仅在 `discovery_and_tags.rs` 内置了数十条硬编码对照表，缺少独立词典存储、版本更新与回滚机制；`upstream/pixiv-api` 的 `illust_bookmark_add` 存在 `tags` 未按 `tags[]` 重复表单项编码的问题；`source_capabilities.rs` 中的 `bookmark.remoteSync` 声明与实际实现漂移。
3. 直接下载社区 SQLite（如 `ffdkj`）作为运行时主库存在 Schema 漂移、SQLite 触发器注入风险与更新覆盖用户修订的问题；Pawchive 与 Danbooru 标签语义体系不同，强制合并会造成跨站污染。

## 决策内容

### 1. 三层物理隔离存储与 Room v14 零破坏

依托 [ADR-0023](./0023-freya-dotdir-project-isolated-storage.md) 规范目录树，将词典与操作审计从 `ptilo_rust.db`（保持 `PRAGMA user_version = 14` 不变）拆出：

- **第 1/2 层（只读公共词典域）**：`.freya/shared/dictionaries/ptilo/`，由 `manifest.json` 原子指向各站点独立运行时 SQLite（`releases/<site_namespace>/rev-<ver>.sqlite`）及跨站显式桥接库（`releases/cross_links/`）。
- **第 3 层（用户数据与在线缓存）**：`.freya/projects/ptilo/database/ptilo_tag_user.db`，包含 `user_tag_overrides`、`user_tag_aliases`、`online_tag_cache`、`observed_archive_tags`（按 `(site_namespace, service, creator_id)` 隔离）与 `bookmark_local_tags`。公共词典升级期间完全不打开用户库。
- **Agent 操作审计库**：`.freya/projects/ptilo/database/ptilo_agent_ops.db`，持久化两阶段执行计划与执行前镜像，支持幂等重放、部分失败重跑与前镜像回滚。

### 2. 五概念分离与命名空间隔离

新设纯 Rust 框架无关 crate `vendor/ptilo/rust/crates/ptilo-dictionary`，严格区分 `raw_tag`、`canonical_tag`、`aliases`、`translations` 与 `description`。展示译名按 `UserManualLocked > UserManual > SiteNative > CuratedCommunity > OnlineCache > CrossSiteInherited > LlmFallback` 裁决，检索别名永不污染正式展示译名；各站以 `(site_namespace, sub_scope)` 强隔离，Pawchive 不混入 Booru 主词典。

### 3. 零信任安全导入与原子回滚

导入 `ffdkj`、`deepghs/site_tags` 或 JSONL/PO 补丁时，第三方 SQLite 必须在沙箱中以只读防御模式（`SQLITE_OPEN_READ_ONLY` + `query_only = ON` + `trusted_schema = OFF` + 拒绝触发器/异常结构）校验表列和最小行数，仅抽取纯数据行重建受控运行时库并构建 FTS5 索引，通过 `PRAGMA integrity_check` 后原子更新 `manifest.json` 并保留上一版支持一键回滚。

### 4. 在线补充边界与收藏单一真源

Pixiv App API `translated_name`、Booru Wiki 与 Pawchive 帖子/创作者标签在既有读取链路中被动沉淀；Pixiv Web `/ajax/tag/info` 与 `venire-translation-core` LLM 兜底默认关闭，仅显式请求时触发。`ptilo-engine` 统一承接 Pixiv 收藏标签读写/迁移与跨站本地收藏组织标签，修复 `upstream/pixiv-api` 的 `tags[]` 编码并对齐 `source.capabilities`。

### 5. Agent 两阶段 `Plan -> Apply` 与单一入口复用

Agent 与批量整理操作强制经由 `plan`（`--dry-run`）→ `apply`（`confirmedByUser + expectedPlanHash + idempotencyKey + unresolvedCount == 0`）执行，Booru/Pawchive 远端参数强守卫 `strict_raw` 禁止译名直写远端；Pixiv 远端收藏默认 `strict_raw` 且仅显式模式允许写入展示译名。CLI（`ptilo` / `venire ptilo`）通过 `CommandDescriptor` 单一真源暴露能力；MCP 适配器暂不新建或修改。
