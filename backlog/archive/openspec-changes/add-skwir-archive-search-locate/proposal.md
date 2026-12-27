> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

# Change: Skwir 压缩包内搜索定位、临时叠层封面与预览命中页置顶

## Why

在本地漫画/图集收藏中，大量作品以 `.zip`/`.cbz`/`.rar`/`.cbr`/`.7z`/`.cb7`/`.tar`/`.tgz` 压缩包形式存放，单本常包含数十至数百页图片，其中往往只有少数页面带有特定标签（如 TagSpaces `.ts/<file>.json` sidecar 或文件名内联 `[tag1 tag2]` 标签），或满足多标签 AND/NOT 组合条件。

此前：
1. `skwir-plugin-search-pool` 仅索引磁盘顶层文件，不扫描压缩包内部成员，导致搜不到仅存在于压缩包某几页上的标签组合；
2. 即使搜索结果列出压缩包，网格视图仍显示默认封面（通常为第 1 页），用户无法直观分辨是哪一页命中；
3. 此前轻量阅读器仅位于嵌入式 `tools/skwir/view/src/light_reader.rs`，独立版 Wulfperl.app 无法复用，且预览压缩包时也不会把搜索命中页置顶。

## What Changes

1. **压缩包内逐页增量索引（`skwir-plugin-search-pool`）**
   - 新增 `tools/skwir/plugins/search_pool/src/archive_index.rs`，支持 `.zip`/`.cbz`/`.rar`/`.cbr`/`.7z`/`.cb7`/`.tar`/`.tgz` 压缩包内图片成员的增量扫描。
   - 在 SQLite 中新增 `pool_archive_watermarks`、`pool_archive_members`、`pool_preset_archive_hits` 三张表，按 `(archive_path, mtime_secs, size)` 水位线跳过未变动的压缩包。
   - 同时解析压缩包内 TagSpaces `.ts/*.json`（含单图 sidecar 与同目录 `tsm.json`）以及文件名内联 `[tag1 tag2]` 标签，对**单个图片成员**独立求值预设的 `include_tags` / `exclude_tags` / `extensions` / `name_contains` 规则，避免跨页误匹配。
   - 保持搜索结果中每个压缩包仅占 1 项，并将所有命中页按自然序记录在 `pool_preset_archive_hits`。
2. **网格视图临时叠层封面（`tools/skwir/archive_match_cover.patch` + `provider.rs`）**
   - 在 `pool:/<preset_id>` 列表中，仅为当前搜索命中的压缩包条目附加临时元数据 `"search_pool.matched_cover"`，指向提取并缓存在 `<cache>/archive-match-thumbs/` 中的首张命中页图片（不修改压缩包全局缩略图缓存）。
   - 在 `crates/ui/src/views/grid.rs` 中，当条目携带 `"search_pool.matched_cover"` 时，将**原压缩包封面缩略图作为底层卡片轻微偏移并降饱和/降透明堆叠在下方**，上方以原始宽高比叠加**临时命中页封面**，并在角标展示命中页码（如 `P.87` 或 `P.87 +2`）。离开搜索视图进入普通目录时，压缩包封面完全恢复原状。
3. **独立插件 `skwir-plugin-light-reader` 与预览命中页置顶**
   - 将 `tools/skwir/view/src/light_reader.rs` 提升为独立插件 crate `tools/skwir/plugins/light_reader/`，通过 `tools/skwir/light_reader_wire.patch` 接入 `crates/skwir`（独立版与嵌入式版共用）。
   - 当活动窗格处于 `pool:/<preset_id>` 且选中的压缩包存在内部命中页时，`ArchiveLightReader`（此时同时接管 `.cbz`/`.cbr`/`.cb7`）通过 `skwir_plugin_search_pool::active_archive_hits` 读取命中页列表，将命中页置顶到 `DocumentSession` 最前方，设置 `DocumentInfo.labels`（`★ P.87` 等）与可点击的 `DocumentInfo.outlines`（`★ 命中页 (N)`、各命中页、`完整顺序 (从 P.1 开始)`）。
   - 独立版注册 `venire.open` 命令（macOS 下执行 `open -a Venire <path>`）与预览菜单项 `在 Venire 中打开`（owner `light_reader.venire`）；嵌入式 `rossi_plugin.rs` 移除该独立菜单项并继续由 `rossi.open_in_reader` 接管。
4. **构建与独立版发布打包**
   - 更新 `tools/skwir/prepare.py`、`tools/skwir/series`、`tools/skwir/workspace.patch`，验证 `-p1 -F0` 无偏移应用，通过 `skwir-plugin-search-pool` 与 `skwir-plugin-light-reader` 单元测试，并编译打包独立版 `Wulfperl.app` / `Wulfperl-macOS.dmg`。

## Impact

- **Upstream Baseline**: `skwir-org/skwir` commit `82bc1a359ce3c3c2abcaf068fa203c01af733bab`
- **New Plugin Crate**: `tools/skwir/plugins/light_reader/`
- **Modified Plugin Crate**: `tools/skwir/plugins/search_pool/`
- **New Decoupled Patches (`-p1 -F0`)**:
  - `tools/skwir/light_reader_wire.patch`
  - `tools/skwir/archive_match_cover.patch`
- **Modified Embedded Bridge**: `tools/skwir/view/src/lib.rs`, `tools/skwir/view/src/rossi_plugin.rs` (remove duplicate `tools/skwir/view/src/light_reader.rs`)
