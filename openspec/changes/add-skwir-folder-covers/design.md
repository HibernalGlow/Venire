## Context
Skwir 在 `crates/core/src/entry.rs` 已定义 `keys::PLACE_PICTURES`，其值为 `Value::List([Value::List([Value::Text(path), Value::UInt(dev), Value::UInt(ino), Value::Time(modified)]), ...])`。`crates/ui/src/views/grid.rs` 的 `mosaic_of` 已经能够解析该元数据并通过 `Shell::thumb_of(entry, mtime, quality)` 请求缩略图。

`Shell::thumb_of` 会通过 `skwir_platform::mime::by_name` 推断 MIME，查询 GPU `ThumbCache` LRU，并经由 `App::thumbnails` 调度到磁盘缓存（`FreedesktopCache`）、内置图像解码器（`ImageDecoder`）、系统缩略图（macOS Quick Look）与 `ImageMagick`，同时自动按 `FileId(dev, ino)` 与 `mtime` 失效和去重。

## Goals / Non-Goals
### Goals
- 100% 复用 Skwir 原生 `MetadataProvider` 按可见范围后台填充机制与 `Thumbnails` 缓存/解码管线，不引入额外数据库或解码器。
- 严格遵循 Venire 上游解耦规范：以单一补丁 `tools/skwir/folder_covers.patch` 交付，满足 `patch -s -p1 -F0`，且不改动 `Cargo.lock`。
- 严格遵守 Skwir 远程挂载与车道隔离不变量（`App::shows_thumbnail_in` 与 ADR-077 `reach::lane_named`），避免远程目录或跨挂载符号链接阻塞当前列表车道。
- 针对漫画/图集目录优化封面选择：优先显式封面文件，其次自然排序首图，支持有界浅层子目录穿透与漫画归档兜底。

### Non-Goals
- 不在目录列表中预扫描不可见目录（完全依赖 `GridView::render` 的 `request_hydrate` 可见窗口批次）。
- 不为普通目录生成 2×2 四宫格拼接（漫画/图集目录通常首图即封面，单图封面观感更好且减少 75% 解码与显存开销）。

## Decisions

### 1. 宿主插件与解耦形态
- **决定**：将封面发现提供者作为新模块 `crates/plugins/thumbnails/src/folder_covers.rs` 放入现有 `skwir-plugin-thumbnails` crate，由 `ThumbnailsPlugin::register` 注册到 `app.metadata`。
- **原因**：
  - `skwir-plugin-thumbnails` 已存在于上游 `Cargo.lock` 与 `skwir::at_start`，不增加新 workspace crate，确保 `embed_macos.sh` 的 `cargo build --locked` 无冲突。
  - 同时服务于 Venire 嵌入式 Skwir 与独立 Skwir（以及可同步至 `Wulfperl`）。
  - 与 `ThumbnailsPlugin` 生命周期绑定：禁用缩略图插件时自动停用。

### 2. 封面发现策略（`folder_covers::pick_cover`）
按以下优先级与预算为每个普通目录选取 **1** 个最佳封面文件：
1. **前置跳过**：
   - 若设置 `thumbnails.folder_covers` 为 `false`，整批直接返回。
   - 若 `app.shows_thumbnail_in(&dir_probe, None, &met)` 为 `false`（例如禁用了远程缩略图），整批直接返回。
   - 仅处理 `e.is_dir() && !e.is_place()` 且尚未设置 `keys::PLACE_PICTURES` 的条目。
   - 跳过未解析符号链接与跨车道符号链接（`lane_named(&opens.path, Some(opens.id), &met) != here`，遵守 ADR-077）。
   - 跳过常见应用包/代码目录后缀与名称（`.app`, `.bundle`, `.framework`, `.xcodeproj`, `.xcworkspace`, `.photoslibrary`, `.pkg`, `.kext`, `.plugin`, `.git`, `node_modules`, `target`）。
2. **目录内扫描优先级**（每目录最多检查 `MAX_ENTRIES_PER_DIR = 256` 项，忽略 `.` 开头的隐藏项）：
   - **P1 显式封面图**：文件名主干（ASCII 忽略大小写）为 `cover`、`folder`、`poster`、`thumb`、`front` 且为支持的图片格式 -> 立即命中。
   - **P2 直接子图片**：自然排序（`natural_cmp`，数字段按数值比较、字母忽略大小写）最小的支持图片文件（通过 `skwir_platform::mime::by_name` 判断 `image/*`，并补充常见现代格式扩展名 `avif`/`heic`/`heif`/`jxl`/`webp`）。
   - **P3 有界子目录穿透**：若当前目录无直接图片，按自然排序遍历非隐藏子目录（最大深度 `MAX_DEPTH = 4`，单目录累计最多读取 `MAX_DIRS_VISITED = 8` 个子目录，记录已访问 `FileId` 防止符号链接循环），找到首个符合 P1/P2 的图片。
   - **P4 直接子归档/文档兜底**：若 P1–P3 均未找到图片，取自然排序首个支持的归档或文档文件（`.cbz`, `.cbr`, `.zip`, `.rar`, `.7z`, `.pdf`, `.epub`），交由 Skwir 归档/系统缩略图提供者生成封面。
3. **元数据写入**：
   - 通过 `EntryRef::from_path` 与 `std::fs::metadata` 读取封面文件的 `(dev, ino)` 与 `modified`，写入 `keys::PLACE_PICTURES`（`Provenance::Detected`），格式与 `plugins/tags/src/location.rs` 完全一致。

### 3. 网格视图渲染（`crates/ui/src/views/grid.rs`）
- 扩展 `mosaic` 接收 `color: Option<usize>`，保留标签位置的彩色边框行为不变。
- 新增 `folder_cover(shell, pictures, side, quality, theme, fallback)`：
  - 对首个封面条目调用 `shell.thumb_of(entry, mtime, quality)`。
  - `ThumbView::Ready(thumb)`：复用 `fitted()` 按原图宽高比等比缩放至 `inner = side - 2 * FRAME` 内，以 `ObjectFit::Contain` 渲染在 `FRAME = 3.0`、圆角 `rounded_md()`、中性边框 `theme.border` 与 `theme.surface` 背景的紧凑边框容器内，既不裁剪原图，又与普通散图文件有视觉区分。
  - `ThumbView::Pending`：展示 `side * 0.6` 占位框（与普通缩略图一致），待后台缩略图就绪后由 `Shell` 自动唤醒重绘。
  - `ThumbView::Unavailable`：直接返回 `fallback`（原始文件夹图标），确保任何解码失败或不支持的格式不会留下空白灰块。

## Risks / Trade-offs
- **大目录 I/O 风险**：若父目录包含成百上千个子目录，一次性全量扫描会拖慢列表响应。
  - *缓解*：Skwir `GridView` 仅对当前可见区域调用 `request_hydrate`；单目录扫描上限 `256` 项，子目录穿透深度上限 `4`、最多访问 `8` 个目录，且在后台元数据工作线程执行，不阻塞 UI 线程。
- **缓存新鲜度**：如果目录内的封面图片被替换或重命名，目录本身的 mtime 变化或重新进入目录会重新触发 hydration；封面文件自身内容修改则由 `PLACE_PICTURES` 中携带的 `mtime` 自动触发 `Shell::thumb_of` 缓存键更新。

## Exact Modification Inventory
- Patch file: `tools/skwir/folder_covers.patch`
- Upstream baseline: `skwir` `v0.11.0` (`82bc1a359ce3c3c2abcaf068fa203c01af733bab`)
- Patched files:
  1. `crates/plugins/thumbnails/src/folder_covers.rs` (added): `Provider`, `pick_cover`, `is_cover_image`, `is_fallback_media`, `natural_cmp`, unit tests.
  2. `crates/plugins/thumbnails/src/lib.rs` (modified): `mod folder_covers;`, `FOLDER_COVERS` setting declaration, `app.metadata.register(ID, ...)` in `ThumbnailsPlugin::register`.
  3. `crates/ui/src/views/grid.rs` (modified): `cell()`, `folder_cover()`, `mosaic()` signature (`color: Option<usize>`), unit tests.
