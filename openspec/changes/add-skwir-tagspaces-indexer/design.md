# Design: Skwir TagSpaces 兼容索引器与只读压缩包扩展

## 1. 架构总览与三层边界

系统严格分离**真相源（SoT）**、**TagSpaces 互操作层**与**Skwir 高速查询及扩展索引层**，避免发明与 TagSpaces 冲突的私有标签库：

1. **真相源（SoT，只读/标准读写）**：
   - 文件 sidecar：`<dir>/.ts/<filename>.<ext>.json`（读取 `id`、`tags[].title/color/textcolor`、`description` 及 `tagspaces_rating.patch` 扩展的 `rating: 0.5..=5.0`）。
   - 目录 sidecar：`<dir>/.ts/tsm.json`（读取目录级 `tags`、`description`、`rating`）。
   - 文件名内嵌标签：解析 TagSpaces 标准括号语法 `name [tag1 tag2].ext`，与 sidecar 标签按大小写不敏感去重合并。
   - 位置标签库（可选只读）：`<root>/.ts/tsl.json`（存在时仅用于补充标签分组与默认配色，不作为强依赖）。
   - 压缩包整体标签：与其他物理文件一致，直接存放在 `<dir>/.ts/<archive>.<ext>.json`。
2. **TagSpaces 互操作层（可选导出）**：
   - `<root>/.ts/tsi.json`：标准 TagSpaces 位置索引 JSON 数组，**仅包含真实物理文件与目录**，绝不写入压缩包虚拟路径，确保 TagSpaces 桌面端、`tscmd` 与 Skwir `IndexHint` 100% 兼容。
   - `<root>/.ts/tsft.jsonl`：仅在显式开启 `--fulltext` 且 `--emit-tsi` 时按行输出纯文本提取结果。
3. **Skwir SQLite 查询与扩展索引层**：
   - 独立 SQLite 数据库（默认位于 Skwir 数据目录或 CLI 指定的 `--db` 路径，默认开启 `WAL` 与 `foreign_keys = ON`）。
   - 承担多标签倒排筛选、命名空间前缀统计、双重目录水位线增量更新以及**默认关闭的压缩包只读虚拟条目索引**。

---

## 2. SQLite Schema 定稿（v1）

```sql
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);
-- 初始写入: ('schema_version', '1')

CREATE TABLE IF NOT EXISTS roots (
    root_id           INTEGER PRIMARY KEY AUTOINCREMENT,
    root_path         TEXT NOT NULL UNIQUE,      -- 规范化绝对路径
    archives_enabled  INTEGER NOT NULL DEFAULT 0, -- 0=关闭(默认), 1=开启
    fulltext_enabled  INTEGER NOT NULL DEFAULT 0, -- 0=关闭(默认), 1=开启
    last_scan_at      INTEGER NOT NULL DEFAULT 0  -- Unix 秒
);

CREATE TABLE IF NOT EXISTS dir_watermarks (
    root_id       INTEGER NOT NULL REFERENCES roots(root_id) ON DELETE CASCADE,
    rel_dir       TEXT NOT NULL,                  -- 相对 root_path，根目录为 ""
    dir_mtime_ns  INTEGER NOT NULL,               -- 目录自身 mtime (纳秒)
    ts_mtime_ns   INTEGER,                        -- <dir>/.ts 目录 mtime，无 .ts 时为 NULL
    scanned_at    INTEGER NOT NULL,
    PRIMARY KEY (root_id, rel_dir)
);

CREATE TABLE IF NOT EXISTS entries (
    entry_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    root_id       INTEGER NOT NULL REFERENCES roots(root_id) ON DELETE CASCADE,
    rel_path      TEXT NOT NULL,                  -- 相对 root_path（POSIX 斜杠）
    rel_dir       TEXT NOT NULL,                  -- 所属父目录相对路径
    name          TEXT NOT NULL,                  -- 文件名或目录名
    ext           TEXT NOT NULL DEFAULT '',       -- 小写无点扩展名，目录为空
    is_dir        INTEGER NOT NULL DEFAULT 0,     -- 0=文件, 1=目录
    size_bytes    INTEGER NOT NULL DEFAULT 0,
    mtime_ns      INTEGER NOT NULL DEFAULT 0,
    sidecar_id    TEXT,                           -- .ts/*.json 中的 id
    description   TEXT,                           -- sidecar description
    rating_half   INTEGER,                        -- 半星整数 1..=10（对应 0.5..=5.0），无则 NULL
    is_archive    INTEGER NOT NULL DEFAULT 0,     -- 1=支持的压缩包文件
    archive_scan_mtime_ns INTEGER,                -- 上次扫描包内成员时的 mtime_ns
    archive_scan_size     INTEGER,                -- 上次扫描包内成员时的 size_bytes
    UNIQUE (root_id, rel_path)
);

CREATE TABLE IF NOT EXISTS entry_tags (
    entry_id   INTEGER NOT NULL REFERENCES entries(entry_id) ON DELETE CASCADE,
    tag_raw    TEXT NOT NULL,                     -- 原始大小写标签（如 artist:foo）
    tag_norm   TEXT NOT NULL,                     -- trim + lowercase 归一化标签
    namespace  TEXT NOT NULL DEFAULT '',          -- 首个 ':' 前的前缀（无则 ''）
    source     TEXT NOT NULL,                     -- 'sidecar' | 'filename'
    color      TEXT,                              -- sidecar 可选背景色
    PRIMARY KEY (entry_id, tag_norm)
);

CREATE TABLE IF NOT EXISTS archive_members (
    member_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    archive_entry_id INTEGER NOT NULL REFERENCES entries(entry_id) ON DELETE CASCADE,
    virtual_path     TEXT NOT NULL,               -- "<archive_rel_path>!/<member_rel_path>"
    member_path      TEXT NOT NULL,               -- 归档内部相对路径（POSIX 斜杠）
    member_name      TEXT NOT NULL,               -- 归档内部基名
    member_ext       TEXT NOT NULL DEFAULT '',    -- 小写无点扩展名
    size_bytes       INTEGER NOT NULL DEFAULT 0,
    embedded_meta    TEXT,                        -- 可选轻量元数据 JSON（如 ComicInfo.xml 提取摘要）
    UNIQUE (archive_entry_id, member_path)
);

CREATE INDEX IF NOT EXISTS idx_entries_root_dir  ON entries(root_id, rel_dir);
CREATE INDEX IF NOT EXISTS idx_entries_root_ext  ON entries(root_id, ext);
CREATE INDEX IF NOT EXISTS idx_entries_rating    ON entries(root_id, rating_half);
CREATE INDEX IF NOT EXISTS idx_entry_tags_norm   ON entry_tags(tag_norm, entry_id);
CREATE INDEX IF NOT EXISTS idx_entry_tags_ns     ON entry_tags(namespace, tag_norm);
CREATE INDEX IF NOT EXISTS idx_archive_name      ON archive_members(member_name);
CREATE INDEX IF NOT EXISTS idx_archive_ext       ON archive_members(member_ext);
```

### 关键 Schema 不变量
- **级联清理**：删除或移动压缩包本体导致 `entries` 行被删除时，`archive_members` 与 `entry_tags` 自动通过 `ON DELETE CASCADE` 级联清理，不留孤儿虚拟条目。
- **半星评分对齐**：`rating_half` 采用与 `tools/skwir/tagspaces_rating.patch` 完全一致的 `1..=10` 半星整数表示（导出 `tsi.json` 时再还原为整数或 `.5` 浮点）。

---

## 3. 压缩包只读扩展契约

- **默认关闭**：未开启 `--archives`（或 `roots.archives_enabled = 0`）时，扫描器只记录 `is_archive = 1`，不打开归档、不写入 `archive_members`。
- **绝不解压落盘**：
  - Phase 1（纯 Rust 默认支持）：`.zip` / `.cbz` 通过 `zip` crate 直接读取 Central Directory。
  - Phase 2（可选 Cargo feature）：`archive-7z`（读取 7z 目录表）、`archive-rar`（可选外部/绑定只读列举，默认关闭以保证纯 Rust 零 C++ 构建）。
- **路径安全与规范化**：统一剥离前导 `/`、`./` 与含 `..` 的非法归档成员路径，转成 POSIX `/` 分隔符，拼接为 `<archive_rel_path>!/<member_rel_path>`。
- **增量跳过**：若 `entry.mtime_ns == entry.archive_scan_mtime_ns && entry.size_bytes == entry.archive_scan_size`，跳过该压缩包扫描。
- **只读与禁写保证**：压缩包成员严禁生成 `.ts/` sidecar，严禁写入 `.ts/tsi.json`，任何写标签操作在 UI/CLI 层均只作用于压缩包本体 `entries` 行。

---

## 4. 独立 CLI 参数定稿（`skwir-index`）

二进制名：`skwir-index`，所有子命令均支持 `--db <path>`（默认 `~/.freya/skwir/library_index.sqlite`）与 `--json`（结构化 JSON 输出，便于脚本与 Agent 集成）。

### 4.1 `skwir-index scan <ROOT...>`
扫描或增量更新一个或多个外部根目录。
- `--archives`：为本次扫描启用压缩包只读内部成员索引（默认 `false`）。
- `--archive-meta`：在 `--archives` 开启时，额外解析包内轻量 `ComicInfo.xml`（单文件上限 256 KiB，默认 `false`）。
- `--fulltext`：启用纯文本文件全文提取（默认 `false`）。
- `--emit-tsi`：同步将物理条目增量写出/更新到 `<ROOT>/.ts/tsi.json`（不含压缩包虚拟条目；默认 `false`）。
- `--force`：忽略 `dir_watermarks` 与压缩包 `(size, mtime)` 水位线，强制全量重建。
- `--ignore <GLOB>`（可重复）：附加忽略规则（默认跳过 `.ts`、`.git`、`.DS_Store`、`node_modules`、`target`）。
- 输出摘要：`dirs_scanned`、`dirs_skipped`、`entries_upserted`、`entries_removed`、`archives_scanned`、`members_indexed`、`tsi_emitted`、`elapsed_ms`。

### 4.2 `skwir-index query <ROOT>`
查询已索引的物理条目与（可选）压缩包虚拟条目。
- `-q, --query <EXPR>`：混合查询表达式：
  - `+tag`：必须包含该标签（AND，大小写不敏感）
  - `-tag`：必须不包含该标签（NOT）
  - `|tag`：OR 分组（命中任意一个即可）
  - 裸词：匹配文件名、相对路径、描述（以及开启 `--archives` 时的 `member_name`/`member_path`）
- `--ext <LIST>`：逗号分隔扩展名过滤（如 `avif,png,zip`）。
- `--min-rating <0.5..=5.0>`：最低评分过滤。
- `--archives`：将匹配到的压缩包虚拟成员（`archive.zip!/member`）一并纳入结果（默认仅查物理条目）。
- `--limit <N>`（默认 `100`）、`--offset <N>`（默认 `0`）。
- `--sort <path|mtime|size|rating>`（默认 `path`）。

### 4.3 `skwir-index stats <ROOT>`
输出标签与条目统计信息。
- `--prefix <NS:>`：按命名空间前缀过滤（如 `artist:`、`character:`）。
- `--top <N>`（默认 `50`）：按频次降序返回前 N 个标签。
- `--include-archives`：附带压缩包数量与已索引虚拟成员总数统计。

### 4.4 `skwir-index verify <ROOT>`
只读一致性校验（绝不删除任何用户文件）。
- 检查孤儿 `.ts/*.json`（无对应物理文件）、损坏 JSON、以及（如存在）`.ts/tsi.json` 与当前物理条目的差异，返回只读报告。

---

## 5. Skwir 插件接口定稿（`skwir-plugin-tagspaces-index`）

参考 `tools/skwir/plugins/search_pool` 的成熟模式（`verified`）：

- **插件注册**：实现 `skwir_core::plugin::Plugin`，`ID = "tagspaces_index"`，通过最小补丁 `tools/skwir/tagspaces_index_wire.patch` 注册到 `crates/skwir/src/lib.rs::built_in()`。
- **异步与零阻塞约束**：所有 SQLite 读写与目录/压缩包扫描均通过 `app.scheduler.spawn(Priority::Background, ...)` 执行，严禁在 GPUI 渲染线程执行同步 SQLite 或文件 I/O。
- **执行器事件增量联动**：注册 `app.executor.observe(ID, ...)` 监听 `Change::Metadata` / `Rename` / `Move` / `Copy` / `Restore` / `Trash` / `Delete` / `Remove` / `Swap`，对已纳管根目录下的受影响路径执行增量单条刷新或级联删除。
- **暴露命令（`app.commands.register`）**：
  - `tsindex.scan`：参数 `{ root, archives?, emit_tsi?, force? }`，后台触发增量/全量扫描。
  - `tsindex.query`：参数 `{ root, query, ext?, min_rating?, archives?, limit?, offset? }`，返回匹配条目列表（含物理路径与可选虚拟路径）。
  - `tsindex.stats`：参数 `{ root, prefix?, top? }`，返回标签频次统计。
  - `tsindex.status`：参数 `{ root? }`，返回已纳管根目录、上次扫描时间、条目数与归档索引开关状态。
- **与现有插件的协作**：
  - 与 `skwir-plugin-tagspaces` 互补：所有写标签/写评分操作仍由 `skwir-plugin-tagspaces` 落盘到 `.ts/`，随后通过 `Change::Metadata` 触发本插件增量同步。
  - 与 `skwir-plugin-search-pool` 解耦：两者各自维护独立插件边界，后续 `search_pool` 可选择复用 `tagspaces-indexer` 加速预设刷新，但本次变更不强行重构 `search_pool`。

---

## Decisions

- **D1 — 压缩包成员只读不写 sidecar**：所有标签/描述/评分仅写入压缩包本体 `.ts/<archive>.<ext>.json`；压缩包内部条目仅作为只读虚拟索引存于 SQLite `archive_members`，不写入 `.ts/tsi.json`。状态：`verified`（用户决策确认）。
- **D2 — 双水位线增量判定**：目录扫描同时校验 `dir_mtime_ns` 与 `.ts` 子目录 `ts_mtime_ns`，修复仅修改 sidecar 导致目录未重扫的漏检问题。状态：`source-inferred`。
- **D3 — 纯 Rust 优先与可选归档 feature**：首批仅强制依赖 `zip`（纯 Rust 读 Central Directory），7z/RAR 作为可选 Cargo feature 隔离，确保 macOS `--locked` 构建稳定。状态：`source-inferred`。
- **D4 — 独立插件与上游友好解耦**：核心库 `tagspaces-indexer` 零 GPUI 依赖，插件注册沿用 `tools/skwir/plugins/` + 最小补丁方式，便于向上游提 PR 或独立升级 Skwir 基线。状态：`verified`（参照 `tools/skwir/series` 与 `search_pool` 现有模式）。

## 范围外（out of scope）

- 不实现压缩包内单页的标签/评分/描述持久化写入。
- 不实现自动清理/删除孤儿 `.ts/*.json` 的破坏性写操作（`verify` 严格只读）。
- 不修改 `venire.DESIGN` 或 Skwir GPUI 界面布局。
