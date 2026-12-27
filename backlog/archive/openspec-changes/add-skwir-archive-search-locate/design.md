# Design: Skwir 压缩包内搜索定位、临时叠层封面与预览命中页置顶

## Architecture Overview

本方案严格遵循 Venire 的 Extension/Patch-First 解耦规范：95%+ 逻辑位于独立插件 crate（`skwir-plugin-search-pool`、`skwir-plugin-light-reader`），对上游 Skwir 的侵入仅限两个最小化 `-p1 -F0` 补丁：
- `tools/skwir/light_reader_wire.patch`：在 `crates/skwir/Cargo.toml` 与 `crates/skwir/src/lib.rs` 注册 `LightReaderPlugin`。
- `tools/skwir/archive_match_cover.patch`：在 `crates/ui/src/views/grid.rs` 的 `cell()` 中识别 `"search_pool.matched_cover"` 元数据并绘制「原封面堆叠在下、命中页临时封面在上 + `P.N` 角标」的叠层瓦片。

## 1. Archive Member Indexing (`skwir-plugin-search-pool`)

### SQLite Schema Extensions (`store.rs`)

```sql
CREATE TABLE IF NOT EXISTS pool_archive_watermarks (
    archive_path TEXT PRIMARY KEY,
    mtime_secs INTEGER NOT NULL DEFAULT 0,
    size INTEGER NOT NULL DEFAULT 0,
    page_count INTEGER NOT NULL DEFAULT 0,
    scanned_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pool_archive_members (
    archive_path TEXT NOT NULL,
    member_index INTEGER NOT NULL,
    member_path TEXT NOT NULL,
    page_num INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    tags_json TEXT NOT NULL DEFAULT '[]',
    PRIMARY KEY (archive_path, member_index)
);

CREATE TABLE IF NOT EXISTS pool_preset_archive_hits (
    preset_id TEXT NOT NULL,
    archive_path TEXT NOT NULL,
    member_index INTEGER NOT NULL,
    member_path TEXT NOT NULL,
    page_num INTEGER NOT NULL,
    hit_rank INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (preset_id, archive_path, member_index),
    FOREIGN KEY (preset_id) REFERENCES search_presets(preset_id) ON DELETE CASCADE
);
```

### Single-Pass Tag Extraction (`archive_index.rs`)

- 支持扩展名：`zip`, `cbz`, `rar`, `cbr`, `7z`, `cb7`, `tar`, `tgz`。
- 扫描压缩包时先对比 `(mtime_secs, size)` 与 `pool_archive_watermarks`；一致且非 `force` 时直接复用 `pool_archive_members`，零解压开销。
- 变动或首次扫描时：
  1. `archive::Session::list(Bounds::QUICK, cancel)` 枚举全部成员；
  2. 过滤并按自然序排序所有可读图片成员（跳过 `.ts/`、`__MACOSX`、隐藏文件、加密成员），分配 1-based `page_num`；
  3. 仅提取 `.ts/*.json`（单图 sidecar `<dir>/.ts/<filename>.json` 与目录级 `<dir>/.ts/tsm.json`，单文件上限 256 KiB），通过单次 `session.read` 读取；
  4. 合并 TagSpaces JSON 的 `tags[].title`、目录 `tsm.json` 标签，以及文件名内联 `[tag1 tag2]` 标签（按空格/逗号拆分，忽略常见分辨率或纯数字方括号）；
  5. 对每个图片成员独立调用 `matches_member_preset(preset, archive_path, &member)`（逐页验证 `include_tags`、`exclude_tags`、`extensions`、`name_contains`）。
- 若压缩包有任意命中页，将其自身写入 `pool_preset_items`（1 项代表该压缩包），并将所有命中页写入 `pool_preset_archive_hits`。

### Ephemeral Matched-Cover Extraction (`archive_index.rs` + `provider.rs`)

- 缓存目录：`app.cache.namespace("archive-match-thumbs").folder("pages")`。
- 缓存文件名：对 `(archive_path, mtime_secs, size, member_index)` 做确定性 hash，保留原图片扩展名。
- `provider.rs` 在 `relist()` 与 `apply()`（hydrate 之后，避免元数据被 fs stat 覆盖）为带有 `pool_preset_archive_hits` 的压缩包写入插件元数据：
  - Key: `"search_pool.matched_cover"`（`MATCHED_COVER_KEY`）
  - Value: `Value::List([Text(cached_path), UInt(dev), UInt(ino), Time(mtime), UInt(page_num), UInt(hit_count)])`
- 仅在 `pool:/<preset_id>` 会话中挂载；压缩包自身的 `thumbnails` 缓存与普通目录视图完全不受影响。

## 2. Stacked Cover Tile Rendering (`tools/skwir/archive_match_cover.patch`)

在 `crates/ui/src/views/grid.rs` 中：
- `matched_cover_of(entry)` 解析 `"search_pool.matched_cover"` 返回 `Option<MatchedCover>`。
- 当 `look.place.is_none() && !look.is_dir && matched_cover.is_some()` 时，调用 `archive_match_cover(shell, matched, zoom as f32, size, theme, picture)`：
  - **底层**：将原压缩包缩略图 `picture` 缩小约 `0.86x`、置入带边框的卡片容器、向左上/右上轻微偏移（`top: 0, left: 0`）并降低不透明度（`opacity(0.55)`），形成清晰可见的「原封面堆叠在下」层次感；
  - **顶层**：通过 `shell.thumb_of(matched.entry, matched.mtime, quality)` 按原始宽高比（`fitted`）渲染临时命中页封面，置于右下偏移位置（`bottom: 0, right: 0`），配 `theme.accent` 细边框与表面底色；
  - **角标**：在顶层封面右下角渲染紧凑胶囊标签：`P.{page_num}`（单页命中）或 `P.{page_num} +{hit_count - 1}`（多页命中）。
  - 若命中页缩略图尚在生成（`ThumbView::Pending`）或不可用，优雅回退到原 `picture`。

## 3. Standalone `skwir-plugin-light-reader` & Preview Hit Pinning

### Plugin Registration
- 新建 `tools/skwir/plugins/light_reader/`（包名 `skwir-plugin-light-reader`），依赖 `skwir-core`、`skwir-platform`、`skwir-plugin-search-pool`。
- 不依赖 `skwir-ui`：直接使用设置键常量 `"ui.folder_preview_names"` 与默认列表追加 `FOLDER_IMAGE_FALLBACKS`。
- 独立版注册 `venire.open` 命令（macOS 上调用 `open -a Venire <path>`）和 `"preview"` 菜单项（owner `VENIRE_MENU_OWNER = "light_reader.venire"`）。
- 嵌入式 `tools/skwir/view/src/rossi_plugin.rs` 在注册时调用 `app.registry.menus.remove_owner(skwir_plugin_light_reader::VENIRE_MENU_OWNER)`，并继续注册嵌入式 `rossi.open_in_reader` 预览菜单项。

### Active-Pane Hit Lookup & Page Pinning
- `skwir_plugin_search_pool::active_archive_hits(app: &App, archive_path: &Path) -> Option<Vec<ArchiveHit>>`：
  - 通过进程内 `Weak<PoolStore>` 注册表获取当前活跃 store；
  - 检查 `app.workspace.read().active().and_then(|p| p.location())` 是否为 `pool:/<preset_id>`；
  - 若是，查询 `store.preset_archive_hits_for(&preset_id, archive_path)`，非空时返回命中页列表。
- `ArchiveLightReader`：
  - 持有 `Weak<App>`；
  - `priority() -> 20`（高于 `comics` 插件默认优先级 `0`）；
  - `accepts(req)`：普通图片压缩包（`zip/rar/7z/tar/tgz/lzh/lha`）始终接受；`.cbz`/`.cbr`/`.cb7` 在 `active_archive_hits(app, &path)` 非空时也接受，从而在搜索池内统一获得命中页置顶能力；
  - `open_document(req, lifetime)`：若存在 `hits`，构建置顶页序 `pinned_pages = [命中页...] + [剩余未命中页...]`，并填充：
    - `info.labels`：命中页为 `"★ P.<orig_page>"`，其余页为 `"P.<orig_page>"`；
    - `info.outlines`：顶部组 `"★ 命中页 (N)"`（depth 0），逐条列出 `"★ P.<orig_page> · <file_name>"`（depth 1，指向置顶后的 1-based 页码），随后 `"完整顺序 (从 P.<first_other> 开始)"`（depth 0，指向非命中页起始页码）。
