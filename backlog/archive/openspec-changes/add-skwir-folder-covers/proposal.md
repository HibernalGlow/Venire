> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

## Why
Skwir 的网格视图目前仅为虚拟标签位置（`place`）提供 `PLACE_PICTURES` 拼图预览，普通目录在 `ThumbCache` 与 `GridView::cell` 中一律返回 `ThumbView::Unavailable` 并回退为通用文件夹图标。对于本地漫画库、图集和媒体目录，用户无法在浏览文件夹时直接通过封面识别内容，体验落后于 Rossi 原版封面网格。

直接移植 Rossi 的 Flutter/Dart `CoverGrid` 会在嵌入宿主中引入第二套目录扫描、缩略图解码与磁盘缓存，造成重复 I/O 与状态分裂。本变更利用 Skwir 原生的 `MetadataProvider` 后台按需填充机制、`keys::PLACE_PICTURES` 元数据通道以及 `Shell::thumb_of` / `Thumbnails` 缩略图管线，以解耦补丁形式为普通目录提供自动封面预览。

## What Changes
- 在 Skwir 的 `skwir-plugin-thumbnails` 插件中新增 `folder_covers` 元数据提供者（通过解耦补丁 `tools/skwir/folder_covers.patch` 交付），按可见批次回填普通目录的 `keys::PLACE_PICTURES`。
- 新增设置项 `thumbnails.folder_covers`（默认 `true`，归属 Views / Thumbnails 分组），允许用户在 Skwir 设置中开关目录封面预览。
- 在 `crates/ui/src/views/grid.rs` 中扩展普通目录渲染：存在有效封面时通过 `Shell::thumb_of` 复用 Skwir 磁盘缓存与 GPU LRU 缩略图绘制带中性边框的目录封面卡片；缩略图不可用时平滑回退到默认文件夹图标，保留选中高亮、标记角标与标签条。

## Capabilities
### New Capabilities
- `skwir-folder-covers`: Skwir 网格视图中普通目录的自动封面发现、远程挂载/安全边界控制、设置开关与原生缩略图管线渲染。

## Impact
- **上游基线**：Skwir `v0.11.0`（`REV = 82bc1a359ce3c3c2abcaf068fa203c01af733bab`）。
- **解耦补丁**：新增 `tools/skwir/folder_covers.patch`（由 `tools/skwir/prepare.py` 以 `patch -s -p1 -F0` 自动应用），不修改 `Cargo.lock`（兼容 `embed_macos.sh` 的 `cargo build --locked`）。
- **涉及文件**：
  - `crates/plugins/thumbnails/src/folder_covers.rs`（新增）
  - `crates/plugins/thumbnails/src/lib.rs`（注册设置项与 `MetadataProvider`）
  - `crates/ui/src/views/grid.rs`（`cell`、`folder_cover`、`mosaic`）

## 范围外（out of scope）
- 不移植 Rossi 的 Dart/Flutter `CoverGrid` 或独立缓存数据库。
- 不修改 `skwir-core` 的缩略图调度器与缓存格式。
- 不实现自定义写入 `.directory` / Finder 自定义图标的持久化编辑流程。
- 不为列表视图（List）或侧边栏位置（Places）强制替换小图标。
