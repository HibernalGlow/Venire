# Ptilo 本地画单分组（Curation Folders）

## Why

Ptilo 目前的收藏管理依赖站点原生的收藏夹/镜像（如 Pixiv `bookmark_mirror_table` 与外部站 `ptilo_local_source_bookmarks`）以及平铺的本地标签（`bookmarks.local_tags.patch`），缺少**跨站混排、可分组、可排序、带自定义封面与备注**的本地画单（Curation Folder）体系。参考 `Pixiv-Shaft` v4.9.14–v4.9.15 的画单分组、收藏夹批量添加与自定义封面设计，将其抽象为 Venire 的纯 Rust 本地优先真源能力，在不改动现有收藏镜像表与远端账号数据结构的前提下提供可离线浏览、可同步备份的画单工作流。

## What Changes

- FEATURE / INTEGRATION。在 `vendor/ptilo/rust/crates/ptilo-engine` 新增独立模块 `curation_folders.rs`，落地 `ptilo_curation_groups`、`ptilo_curation_folders`、`ptilo_curation_folder_items` 三张本地 SQLite 表及 `curation.*` RPC。
- BEHAVIOR。支持按自定义分组（`groupKey`）组织画单、置顶与拖拽排序、跨站作品 `(sourceId, workId)` 批量加入/移出/移动（带去重与原子事务）、画单内作品重排与备注，以及查询单件作品所属画单列表（`curation.work.memberships`）。
- INTEGRATION。支持独立 `curationFolders` 同步域导出与恢复（空时省略字段），保持对旧客户端与既有 ZIP 备份的向后兼容。

## Capabilities

### New Capabilities

- `ptilo-local-curation-folders`：定义跨站本地画单分组、作品条目批量管理、排序/封面元数据、过滤协作以及向后兼容同步契约。

### Modified Capabilities

- `backend-contracts`：将 `curation.groups.*`、`curation.folders.*`、`curation.items.*` 与 `curation.work.memberships` 纳入 Rust 优先（Rust-only）能力契约。

## Impact

- 涉及 `vendor/ptilo/rust/crates/ptilo-engine`（新增 `curation_folders.rs`，最小化接入 `lib.rs`、`local_store/support.rs`、`local_store/dispatch.rs`、`sync_backup_domains.rs` 与 `ptilo_compat_sync/envelope.rs`）。
- Out of scope：本次只落地 OpenSpec 规格与契约；Rust 实现、单测以及 Flutter 画单列表/详情/批量添加 UI 接入按 `tasks.md` 分阶段推进。本变更不包含社区广场、点赞/关注或远端画单发布等服务端社交功能。
