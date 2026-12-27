## Phase 0：OpenSpec、ADR 与前置修复

- [x] 0.1 建立 OpenSpec 变更 `add-ptilo-tag-dictionary-and-agent-bookmarks`、新增 `docs/adr/0030-ptilo-multi-site-tag-dictionary-and-agent-bookmarks.md` 并更新 `openspec/ids.yaml`（验证：`openspec validate add-ptilo-tag-dictionary-and-agent-bookmarks --strict` 与 `openspec validate --specs --strict`）。
- [x] 0.2 修复 `vendor/ptilo/upstream/pixiv-api/src/api/illust.rs` 中 `illust_bookmark_add` 的 `tags[]` 表单编码并补充单元测试（验证：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/upstream/pixiv-api/Cargo.toml`）。
- [x] 0.3 对齐 `vendor/ptilo/rust/crates/ptilo-engine/src/external_sites/source_capabilities.rs` 的 `bookmark.remote_sync` 与实际实现。

## Phase 1：Freya 路径扩展与 `ptilo-dictionary` 独立 Core

- [x] 1.1 在 `core/freya_core/src/paths.rs` 新增 `shared_ptilo_dictionaries_dir`、`ptilo_tag_user_db_path`、`ptilo_agent_ops_db_path` 并通过单测（验证：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path core/freya_core/Cargo.toml`）。
- [x] 1.2 新建纯 Rust crate `vendor/ptilo/rust/crates/ptilo-dictionary`（三层隔离 Schema、五概念模型、FTS5 检索、零信任安全导入 `ffdkj`/`deepghs`/JSONL+PO、原子发布与回滚）并通过完整单测（验证：`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target cargo test --manifest-path vendor/ptilo/rust/Cargo.toml -p ptilo-dictionary`）。
- [x] 1.3 在 `ptilo-engine` 挂载 `DictionaryStore` 与 `dictionary.*` / `tags.*` RPC，升级 `tags.map_query` 与 `tag_exchange` 优先查词典。

## Phase 2：在线补充、Pawchive 观察词典与收藏操作单一真源

- [x] 2.1 实现 Pixiv App API `translated_name` 被动沉淀、按需 Pixiv Web `/ajax/tag/info` 补充（Mock 测试）、按需 LLM 兜底、Booru Wiki 缓存与 Pawchive 按 service 隔离观察词典收集。
- [x] 2.2 在 `ptilo-engine` 补齐 `bookmark.detail_tags`、`bookmark.tags.list`、`bookmark.add`（带 `tags[]`）、`bookmark.list`（带 `tag` 过滤）、`bookmark.tag.rename` / `delete` 与跨站 `bookmarks.*` 统一读取/本地标签叠加（Mock HTTP Server 集成测试通过）。

## Phase 3：Agent Plan-Apply 引擎、CLI 与路由器接入（不含 MCP）

- [x] 3.1 在 `ptilo-engine/src/agent_ops/` 实现 `ptilo_agent_ops.db`、`agent_ops.bookmarks.plan` / `apply` / `retry` / `rollback` / `list` / `inspect`（验证：译名防回传守卫、Hash 防篡改、幂等重放、乐观锁防覆盖、`retry` 与 `rollback` 单测全绿）。
- [x] 3.2 扩展 `core/venire_cli_core`（`ArgKind::StringList`/`Json`、`Permissions::RemoteWrite`、`VenireProfile` 词典/审计库路径），并在 `ptilo-cli` 新增 `tags`、`dictionary`、`bookmarks` 命令族（验证：`cargo test` 覆盖 `venire_cli_core`、`ptilo-cli`、`cli`、`ptilo-frb`、`ptilo-uniffi`）。
- [x] 3.3 更新 `bridges/ptilo_bridge/lib/src/ptilo_backend_router.dart` 启用 `dictionary`、`agent_ops`、`bookmarks` Rust-only 路由前缀并跑通 `flutter test bridges/ptilo_bridge/test/ptilo_backend_router_test.dart`。

## Unknown / Needs Verification

- 真实公网访问 GitHub Raw / jsDelivr（`ffdkj`）及 HuggingFace（`deepghs/site_tags`）全量导入实机吞吐与完整性校验（本轮通过可控本地文件与本地 Mock HTTP 验证）。
- 真实 Pixiv 线上账号 Cookie/OAuth 环境下 `illust_bookmark_add(tags[])`、`/ajax/tag/info` 与收藏标签迁移实测（本轮通过本地 Mock Server 对照官方契约验证）。
- Phase 4 Flutter/CMP UI 接线与三路云同步快照扩展（按计划留待下一轮单独开展）。
