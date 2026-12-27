# Tasks: Skwir TagSpaces 兼容索引器与只读压缩包扩展

## Phase 1: 纯 Rust 索引核心库（`tagspaces-indexer`）

- [x] **1.1 初始化 `tools/skwir/plugins/tagspaces_indexer` crate 与 SQLite Schema v1**
  - 实现 `IndexStore::open` / `open_in_memory`、schema 初始化（`meta` / `roots` / `dir_watermarks` / `entries` / `entry_tags` / `archive_members`）及外键级联清理。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml store::`
  - 状态：`Verified`（`store::tests::schema_upsert_query_and_cascade_delete_archive_members` 通过）

- [x] **1.2 实现 TagSpaces 元数据解析器（`.ts/*.json`、`tsm.json`、文件名 `[tag]`、`rating`、可选 `tsl.json`）**
  - 与 `tools/skwir/tagspaces_rating.patch` 对齐半星评分（`0.5..=5.0` -> `1..=10`），处理损坏 JSON 与非法评分回退。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml parser::`
  - 状态：`Verified`（2/2 用例通过）

- [x] **1.3 实现双水位线增量扫描引擎（`dir_mtime_ns` + `ts_mtime_ns`）与删除裁剪**
  - 验证仅修改 `.ts/` sidecar 能触发目录重扫、未变目录被跳过、删除文件级联清理 `entry_tags`。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml scanner::`
  - 状态：`Verified`（2/2 用例通过）

- [x] **1.4 实现查询引擎（`+tag` / `-tag` / `|tag` / 裸词 / `--ext` / `--min-rating`）与命名空间标签统计**
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml`
  - 状态：`Verified`（8/8 用例通过）

## Phase 2: 压缩包只读扩展与 `.ts/tsi.json` 导出器

- [x] **2.1 实现默认关闭的 ZIP/CBZ 只读 Central Directory 扫描器与 `archive_members` 增量同步**
  - 统一虚拟路径 `<archive_rel_path>!/<member_rel_path>`，路径遍历清洗，按 `(size, mtime)` 跳过未变归档，可选解析 `ComicInfo.xml`（256 KiB 上限）。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml archive::`
  - 状态：`Verified`（2/2 用例通过）

- [x] **2.2 实现标准 `.ts/tsi.json`（及可选 `.ts/tsft.jsonl`）导出器与一致性校验（`verify`）**
  - 断言导出结果绝不含虚拟路径，且字段兼容 TagSpaces 桌面端与 Skwir `IndexHint`。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/tagspaces_indexer/Cargo.toml export::`
  - 状态：`Verified`（1/1 用例通过）

## Phase 3: 独立 Rust CLI（`skwir-index`）

- [x] **3.1 实现 `tools/skwir/plugins/skwir_index_cli`（`scan` / `query` / `stats` / `verify`，支持 `--json`）**
  - 覆盖默认关闭压缩包、按需 `--archives`、`--emit-tsi`、`--force` 与只读 `verify` 集成测试。
  - 验证命令：`cargo test --manifest-path tools/skwir/plugins/skwir_index_cli/Cargo.toml`
  - 状态：`Verified`（`cli_end_to_end_scan_query_stats_verify` 通过）

## Phase 4: Skwir 插件接入与补丁栈集成

- [x] **4.1 实现 `tools/skwir/plugins/tagspaces_index`（`skwir-plugin-tagspaces-index`）**
  - 注册 `tsindex.scan` / `tsindex.query` / `tsindex.stats` / `tsindex.status`，接入 `app.executor.observe` 后台增量同步与 `CancelToken` 取消支持。
  - 验证命令：`cargo test --locked --offline --manifest-path "$TREE/Cargo.toml" -p skwir-plugin-tagspaces-index`
  - 状态：`Verified`（`tests::plugin_scans_queries_stats_and_status` 通过）

- [x] **4.2 更新 `tools/skwir/prepare.py`、`workspace.patch`、`series` 与 `tagspaces_index_wire.patch`**
  - 确保 `prepare.py` 零冲突应用所有补丁且 `--locked --offline` 测试通过。
  - 验证命令：`python3 tools/skwir/prepare.py --check && cargo test --locked --offline --manifest-path "$TREE/Cargo.toml" -p tagspaces-indexer -p skwir-index-cli -p skwir-plugin-tagspaces-index`
  - 状态：`Verified`（23 个补丁 `-F0` 零冲突应用，3 个 crate 共 10/10 测试通过）

## 范围外（out of scope）

- 压缩包内单页标签/评分写入。
- 7z / RAR 默认强依赖（仅预留可选 Cargo feature 接口）。
- Skwir GPUI 前端搜索面板与侧边栏 UI 改造。
