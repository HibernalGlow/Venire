# 设计说明：Ptilo 多站点标签词典与 Agent 收藏管理 Core + CLI

## Context
- 遵循 [ADR-0017](../../../docs/adr/0017-composable-rust-cli-architecture.md)（`CommandDescriptor` 单一真源）、[ADR-0018](../../../docs/adr/0018-ptilo-rustification-and-dual-bindings.md)（Ptilo 后端单 Rust 化与 Room v14 兼容）、[ADR-0023](../../../docs/adr/0023-freya-dotdir-project-isolated-storage.md)（`.freya/` 共享根与项目隔离）与 [ADR-0030](../../../docs/adr/0030-ptilo-multi-site-tag-dictionary-and-agent-bookmarks.md)。
- 本文档聚焦 Core、存储、协议与 CLI 架构决策；不涉及视觉或界面层改动，因此不引用 `venire.DESIGN` 组件点路径。

## Decisions

### Decision 1：三层物理隔离存储与零 Room v14 破坏（对应 `data.ptilo.tag_dictionary_layers`、`data.freya.shared_root`）
- **第 1/2 层（公共只读词典）**：落盘于 `.freya/shared/dictionaries/ptilo/`（`FreyaLayout::shared_ptilo_dictionaries_dir()`），由 `manifest.json` 指向各站 `releases/<site_namespace>/rev-<ver>.sqlite`。以只读模式打开，支持双版本保留与原子回滚。
- **第 2.5 层（跨站显式桥接）**：`releases/cross_links/rev-<ver>.sqlite` 仅记录显式关联边与置信度，绝不合并各站底层词典。
- **第 3 层（用户数据与在线缓存）**：落盘于 `.freya/projects/ptilo/database/ptilo_tag_user.db`（`FreyaLayout::ptilo_tag_user_db_path()`），包含 `user_tag_overrides`、`user_tag_aliases`、`online_tag_cache`、`observed_archive_tags`（按 `(site_namespace, service, creator_id)` 隔离）与 `bookmark_local_tags`。公共词典更新过程完全不打开此库。
- **Agent 操作审计库**：落盘于 `.freya/projects/ptilo/database/ptilo_agent_ops.db`（`FreyaLayout::ptilo_agent_ops_db_path()`），存储 `agent_operation_plans` 与 `agent_operation_items`。
- `ptilo_rust.db` 保持 `PRAGMA user_version = 14` 不变。

### Decision 2：五概念严格分离与确定性译名优先级（对应 `feature.ptilo.tag_dictionary_lookup`）
- 每个条目严格区分 `raw_tag`（站内原始参数）、`canonical_tag`（站内 alias 归约后标准名）、`aliases`（仅用于检索召回，存于 `dict_aliases`/`user_tag_aliases`）、`translations`（正式展示译名，带 `source`/`revision`/`confidence`/`priority_rank`）与 `description`（Wiki/释义摘要）。
- 展示译名裁决顺序：`UserManualLocked(100) > UserManual(90) > SiteNative(80) > CuratedCommunity(70) > OnlineCache(50) > CrossSiteInherited(30) > LlmFallback(20)`。
- Pawchive / Kemono / Coomer 强制按 `(site_namespace, service)` 隔离，禁止继承 Booru 主词典词条污染创作者平台标签。

### Decision 3：零信任安全导入与原子回滚（对应 `feature.ptilo.tag_dictionary_sync_rollback`）
- 支持导入 `ffdkj` Pixiv/Danbooru SQLite、`deepghs/site_tags` SQLite 与 JSONL/PO 文本补丁。
- 第三方 SQLite 必须在沙箱中以 `SQLITE_OPEN_READ_ONLY` + `PRAGMA query_only = ON` + `PRAGMA trusted_schema = OFF` 打开，并拦截任何 `TRIGGER` / 异常 `VIEW` / 未知虚拟表，只通过白名单 `SELECT` 抽取标量值重建受控运行时库 + FTS5 索引。
- 校验 `min_rows`、`PRAGMA integrity_check == "ok"` 与 `PRAGMA foreign_key_check` 后原子更新 `manifest.json`，保留上一版本 `prev_rev` 支持一键回滚。

### Decision 4：在线补充 Opt-in 与被动沉淀边界（对应 `feature.ptilo.tag_dictionary_lookup`）
- Pixiv App API 返回的 `translated_name`、Booru Wiki/Tag 元数据与 Pawchive 帖子/创作者标签在既有读取链路中被动沉淀到本地缓存与观察表，失败静默不阻塞主流程。
- Pixiv Web `/ajax/tag/info?tag=...&lang=zh` 与 `venire-translation-core` LLM 兜底默认关闭，仅当请求显式开启 `allowOnlineLookup` / `allowLlmFallback` 时触发。

### Decision 5：Agent 两阶段 Plan-Apply 与远端标签防回传守卫（对应 `feature.ptilo.agent_bookmark_plan_apply`、`contract.ptilo.remote_tag_guard`）
- `agent_ops.bookmarks.plan`（CLI 默认 `--dry-run`）负责解析全部标签、校验目标站点能力、记录 `unresolvedCount` 并生成带 `planHash` 与 TTL 的持久化计划；`agent_ops.bookmarks.apply` 强制校验 `confirmedByUser == true`、`expectedPlanHash`、`idempotencyKey` 与 `unresolvedCount == 0`。
- Booru / Pawchive 远端参数强制 `strict_raw`，任何中文译名或存在多义歧义的映射立即标记 `UNRESOLVED` / `AMBIGUOUS` 并阻断 Apply；Pixiv 远端收藏标签默认 `strict_raw`，仅在显式 `allow_display_for_pixiv_bookmarks` 时允许写入展示译名并在 Diff 中醒目标注。
- 每次远端写操作前实时拉取最新状态写入 `before_state_json`、校验 `restrict` 未漂移、按集合差分合入（跳过已满足目标态的 `SKIPPED_IDEMPOTENT`），支持部分失败后 `retry` 与基于前镜像的 `rollback`。
- 修复 `upstream/pixiv-api` 的 `tags[]` 编码与 `source_capabilities.rs` 能力矩阵；所有 CLI 命令经 `CommandDescriptor` 单一真源注册，`ptilo` 与 `venire ptilo` 100% 复用 `ptilo-engine`。

## Risks & Mitigations
- **上游 SQLite 结构变化或恶意脚本风险**：只用只读防御模式打开并白名单校验表/列及触发器，重构为 Ptilo 自控 Schema。
- **工作区并发修改风险**：本工作区存在其他任务未提交修改，实施中严禁回滚或修改非本变更文件。
- **公网依赖不可测风险**：核心导入、在线补充与 Pixiv/Booru 写操作全部通过可控本地文件与本地 Mock HTTP Server 覆盖；真实公网与线上 Pixiv 账号写入保留在 `tasks.md` 标注为 `Unknown/Needs Verification`。
