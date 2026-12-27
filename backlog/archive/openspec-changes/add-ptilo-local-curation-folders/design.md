# Design: Ptilo 本地画单分组（Curation Folders）

## 上游参考与解耦边界

- 上游参考：`CeuiLiSA/Pixiv-Shaft` v4.9.14–v4.9.15 中的画单升级（自定义分组、收藏夹批量添加、自定义封面 1:1 裁剪、画单列表与详情）。
- 解耦策略：不引入任何社区广场、云端发布或远端账号绑定逻辑；也不改造既有 `bookmark_mirror_table` 与 `ptilo_local_source_bookmarks` 表结构。所有画单存储、去重、事务批量写入、排序与查询逻辑统一收口到 Rust `vendor/ptilo/rust/crates/ptilo-engine/src/curation_folders.rs`。

## 数据模型（SQLite）

新增三张相互独立的本地表，使用 `PRAGMA foreign_keys = ON` 或应用层事务保证删除画单时同步清理条目：

```sql
CREATE TABLE IF NOT EXISTS ptilo_curation_groups (
    groupKey TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    sortOrder INTEGER NOT NULL DEFAULT 0,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ptilo_curation_folders (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    groupKey TEXT NOT NULL DEFAULT '',
    sortOrder INTEGER NOT NULL DEFAULT 0,
    isPinned INTEGER NOT NULL DEFAULT 0,
    coverSourceId TEXT,
    coverWorkId TEXT,
    coverUrl TEXT,
    coverLocalPath TEXT,
    createdAt INTEGER NOT NULL,
    updatedAt INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ptilo_curation_folder_items (
    folderId TEXT NOT NULL,
    sourceId TEXT NOT NULL DEFAULT 'pixiv',
    workId TEXT NOT NULL,
    workType TEXT NOT NULL DEFAULT 'illust',
    title TEXT NOT NULL DEFAULT '',
    authorName TEXT NOT NULL DEFAULT '',
    coverUrl TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL DEFAULT 0,
    addedAt INTEGER NOT NULL,
    PRIMARY KEY (folderId, sourceId, workId),
    FOREIGN KEY (folderId) REFERENCES ptilo_curation_folders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_ptilo_curation_folders_group_sort
    ON ptilo_curation_folders(groupKey, isPinned DESC, sortOrder ASC, updatedAt DESC);

CREATE INDEX IF NOT EXISTS idx_ptilo_curation_items_work
    ON ptilo_curation_folder_items(sourceId, workId);
```

### 关键设计决策

- **跨站复合主键**：条目以 `(folderId, sourceId, workId)` 为主键，支持同一画单混装 Pixiv、Danbooru、Gelbooru、X、Telegram 等来源作品；`sourceId` 统一经由 `normalize_source_id` 规整，默认 `'pixiv'`。
- **分组弱引用**：画单通过 `groupKey` 关联 `ptilo_curation_groups`。删除分组时 **SHALL NOT** 级联删除画单，而是将其 `groupKey` 置空（归入「未分组」）。
- **封面回退顺序**：`coverLocalPath`（用户自定义本地图）→ 显式指定的 `(coverSourceId, coverWorkId, coverUrl)` → 画单内 `position` 最小条目的 `coverUrl`。
- **单事务批量操作**：`curation.items.batch_add`、`batch_remove`、`move` 与 `reorder` 全部在单个 SQLite 事务内执行，保证重复添加幂等（返回 `added` 与 `skipped` 计数）。

## RPC 契约

- **分组**
  - `curation.groups.list`：按 `sortOrder ASC, createdAt ASC` 返回分组及每组画单数量。
  - `curation.groups.upsert`：创建或更新分组（`groupKey` 可缺省自动生成）。
  - `curation.groups.delete`：删除分组并将该组下画单 `groupKey` 置空。
  - `curation.groups.reorder`：按传入 `groupKeys` 数组重写 `sortOrder`。
- **画单**
  - `curation.folders.list`：支持可选 `groupKey` 过滤（`""` 查未分组，省略查全部）与 `query` 关键字过滤；返回含 `itemCount` 与解析后 `effectiveCoverUrl` / `coverLocalPath` 的列表。
  - `curation.folders.get`：返回画单详情（含条目总数与可选首屏条目）。
  - `curation.folders.create` / `curation.folders.update` / `curation.folders.delete` / `curation.folders.reorder`。
- **条目与归属**
  - `curation.items.list`：支持 `folderId`、`limit`、`offset` 与 `sort`（`manual` / `added_desc` / `added_asc`）。
  - `curation.items.batch_add`：批量加入作品，幂等去重并返回 `{ added, skipped, total }`。
  - `curation.items.batch_remove`：批量移除并返回 `{ removed, total }`。
  - `curation.items.move`：事务内从 `fromFolderId` 移动到 `toFolderId`（自动去重）。
  - `curation.items.reorder`：按传入 `[{ sourceId, workId }]` 重写 `position`。
  - `curation.work.memberships`：给定 `(sourceId, workId)` 返回其所属的全部 `folderIds`，供详情页与「加入画单」面板回显勾选态。

## 云同步与向后兼容

- `sync_backup_domains.rs` 与 `ptilo_compat_sync/envelope.rs` 新增独立顶层字段 `curationFolders`（内含 `groups`、`folders`、`items`）。
- 仅当存在至少一个分组或画单时写出该字段；恢复时按主键做幂等 upsert 合并，保留更晚的 `updatedAt` / `addedAt`。
