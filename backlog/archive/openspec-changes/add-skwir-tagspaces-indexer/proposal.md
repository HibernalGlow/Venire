> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

# Proposal: Skwir TagSpaces 兼容索引器与只读压缩包扩展

- **变更分类**：`FEATURE`
- **受影响的 Capability**：`skwir-tagspaces-indexer`（New Capability）
- **状态标注**：设计提案阶段（现有 `tools/skwir` 现状为 `verified`，新 crate 与接口实现均为 `unknown` / 待实现验证）

## Why

当前 TagSpaces + Skwir 双工具工作流中，文件与目录的真实标签、描述与评分均保存在标准 `.ts/` sidecar（`.ts/<file>.<ext>.json`、`.ts/tsm.json`）及文件名 `[tag]` 中，但大规模本地目录（如漫画、图集、视频与项目文件库）面临三个痛点：

1. **查询与统计性能瓶颈**：Skwir 上游 `crates/plugins/tagspaces` 仅通过 `IndexHint` 被动消费外部生成的 `.ts/tsi.json`，无法独立增量构建索引，也缺乏高效的标签频次统计与多标签倒排筛选能力；而官方 `tscmd` 依赖 Node.js 运行时，不适合作为 Rust 原生桌面端的内嵌依赖。
2. **增量扫描盲区**：仅检查目录自身 `mtime` 无法感知 `.ts/` 子目录内 sidecar 的单独变更；同时现有 `tools/skwir/plugins/search_pool` 面向单条“保存的搜索预设池”，缺少面向整个外部根目录的统一标签/元数据索引库。
3. **压缩包内部检索缺失**：漫画/图集归档（`.zip`/`.cbz`、`.7z` 等）默认无需每次遍历内部文件，但按需检索包内文件名或轻量内嵌清单时，既不能解压到磁盘，也不能把虚拟路径塞进标准 `.ts/tsi.json` 污染 TagSpaces 生态。

本变更以**“TagSpaces `.ts/` 为唯一真相源 + 可选导出标准 `.ts/tsi.json` + Skwir SQLite 倒排查询与只读压缩包扩展”**的三层架构，提供纯 Rust 索引核心库、独立 CLI（`skwir-index`）以及上游友好的 Skwir 内置插件（`skwir-plugin-tagspaces-index`）。

## What Changes

- **纯 Rust 索引核心库（`crates/tagspaces-indexer`）**：
  - 兼容读取 `.ts/<file>.<ext>.json`（含 `tagspaces_rating.patch` 扩展的 `rating`）、`.ts/tsm.json`、文件名 `[tag]` 以及可选只读 `.ts/tsl.json`。
  - 建立本地 SQLite 倒排索引（`entries` / `entry_tags` / `dir_watermarks` / `archive_members`），使用 `dir_mtime` + `ts_dir_mtime` 双水位线实现增量扫描。
  - 提供标准 `.ts/tsi.json`（及可选 `.ts/tsft.jsonl`）增量导出器，严格排除压缩包虚拟路径以保持与 TagSpaces 桌面端及 `tscmd` 100% 兼容。
  - 提供默认关闭的**只读压缩包扩展索引**：不解压到磁盘、不写入任何 `.ts/` sidecar，以 `<archive_rel_path>!/<member_rel_path>` 虚拟路径存入 `archive_members`，按压缩包 `(size, mtime)` 增量失效。
- **独立 Rust CLI（`crates/skwir-index-cli`，二进制名 `skwir-index`）**：
  - 提供 `scan`、`query`、`stats`、`verify` 四个子命令，支持指定外部根目录、按需开启 `--archives` / `--fulltext` / `--emit-tsi`、增量更新与强制全量重建。
- **Skwir 下游插件（`tools/skwir/plugins/tagspaces_index`，crate 名 `skwir-plugin-tagspaces-index`）**：
  - 沿用 `tools/skwir/plugins/search_pool` 的解耦模式接入 `tools/skwir/workspace.patch` 与最小注册补丁，通过 `app.executor.observe` 监听重命名/移动/删除/元数据变更并增量更新索引，向 Skwir 暴露查询与标签统计命令。

## Capabilities

### New Capabilities

- `skwir-tagspaces-indexer`: 兼容 TagSpaces `.ts/` 元数据标准的纯 Rust 增量索引引擎、只读压缩包虚拟条目扩展、独立 CLI 工具及 Skwir 内置插件契约。

## Impact

- **上游基线**：Skwir `v0.11.0`（`tools/skwir/prepare.py` 锁定基线），不破坏上游接口，所有接入保持解耦补丁与独立 crate。
- **新增目录与补丁**：
  - `tools/skwir/plugins/tagspaces_indexer/`（纯 Rust 核心库，零 GPUI 依赖）
  - `tools/skwir/plugins/skwir_index_cli/`（独立 CLI 二进制 `skwir-index`）
  - `tools/skwir/plugins/tagspaces_index/`（Skwir 插件 `skwir-plugin-tagspaces-index`）
  - `tools/skwir/workspace.patch`、`tools/skwir/prepare.py`、`tools/skwir/series` 及最小注册补丁（`tagspaces_index_wire.patch`）
- **不影响现有功能**：不修改 `.ts/` sidecar 写入格式，不改动 `vendor/ptilo` 或 `vendor/rossi` 业务逻辑，不破坏现有 `skwir-plugin-tagspaces` 与 `skwir-plugin-search-pool`。

## 范围外（out of scope）

- **不支持给压缩包内部单文件写入标签、描述或评分**（只做包内只读索引；所有元数据写入均落在压缩包本体 `.ts/<archive>.<ext>.json` 上）。
- 不重打包、修改或解压压缩包内容到磁盘。
- 不替换或迁移 TagSpaces 的 `.ts/` sidecar 为私有封闭媒体库（不复制原始文件）。
- 不在本变更中实现 UI 侧边栏/搜索面板的重绘（UI 消费与视觉契约不在本次范围，不触碰 `venire.DESIGN`）。
- 不批量生成其他未提及的 capability 规格。
