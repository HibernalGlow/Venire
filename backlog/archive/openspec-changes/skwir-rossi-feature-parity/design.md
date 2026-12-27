## Context

当前 Venire macOS 统一宿主通过 `tools/skwir/`（基于上游 Skwir `82bc1a359ce3c3c2abcaf068fa203c01af733bab` + 解耦补丁）与 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart` 将 Skwir 作为 `FileManagerSurface` 的原生实现嵌入 Rossi 工作区。经逐项对照原版 `FileManagerCard`（`vendor/rossi/lib/workspace/widgets/cards/file_manager_card.dart` 及其 `parts/*`）与 `wulfperl`（`book_navigation.rs`、`page_order.rs`、`file_manager/state.rs`），确认以下 5 项 Rossi 专属交互尚未接通。

## Goals / Non-Goals

- **Goals**:
  1. 在不直接修改上游 Skwir 工作树的前提下（所有上游改动收口于 `tools/skwir/shell.patch` 且保证 `-p1 -F0` 干净应用），补齐上述 5 项 Rossi 文件管理器功能缺口。
  2. 保持 `vendor/rossi` 零原生动态库耦合（所有跨层扩展通过 `VenireSkwirFileViewBuilder` 函数签名透传，独立 Rossi 构建零破坏）。
  3. 避免 GPUI `Entity<Shell>` 重入借用风险，在 `Shell::embedded_open` 回调前一次性快照面板列表上下文。
  4. 为全部 5 项能力补齐 Rust 单元测试与 Flutter widget 测试，确保 `prepare.py`、`cargo test`、`flutter test`、`flutter analyze` 全绿。
- **Non-Goals**:
  - 不改动 `SkwirFactory.swift` 的 C ABI（现有 `venire_skwir_command` 与 JSON 事件通道已完整覆盖新增命令与事件）。
  - 不在 Skwir 中同步 Rossi 的目录级临时排序锁（Skwir 原生已有每文件夹视图/排序记忆）。

## Decisions

### 1. 跨卡片 `FileManagerTabBridge` 与 `openTab` 命令

- **上游补丁（`tools/skwir/shell.patch` + `tools/skwir/embed.rs`）**：
  - 在 `Shell` 新增 `open_tab_embedded(location, reveal_name, window, cx) -> bool`：调用 `self.app.new_tab(Some(self.pane), Some(location), true)` 创建并激活新页签；若传入 `reveal_name`，立即注册 `self.wait_reveal(Reveal::new(opened, vec![name]))`，再执行 `self.sync(window, cx); cx.notify();`。
  - 在 `EmbeddedHandle` 暴露 `open_tab(&self, location, reveal_name, window, cx) -> bool`。
- **适配层（`tools/skwir/view/src/lib.rs`）**：
  - `apply_command` 新增 `"openTab"` 分支：若 `path` 为目录，直接以 `(Location::from_path(abs), None)` 新开页签；若为文件，拆分为 `(Location::from_path(parent), Some(file_name))`，使 Skwir 新开父目录页签并高亮滚动到该文件；同时支持已注册的自定义 scheme（如 `archive:`）。
- **Flutter 桥接（`venire_workspace_scope.dart` / `skwir_file_view.dart` / `file_manager_surface.dart`）**：
  - `VenireSkwirFileViewBuilder` 新增 `onTabOpenerChanged: ValueChanged<Future<bool> Function(String path)?>`。
  - `_SkwirViewState` 在 `onConnected` 时回调 `_openInNewTab`（发送 `{'cmd': 'openTab', 'path': path}`），在 `dispose` 时回调 `null`。
  - `FileManagerSurface` 收到非空 opener 时调用 `FileManagerTabBridge.instance.attach(this, _openInNewTab)`，收到 `null`、触发 `_fallback()` 或 `dispose()` 时调用 `detach(this)`。

### 2. Rossi 本地收藏联动（`rossi.toggle_favorite`）

- **菜单与路由（`tools/skwir/view/src/lib.rs`、`embed.rs`、`shell.patch`）**：
  - `OpenEntryKind` 新增 `ToggleFavorite`；`Shell::carry_out_asked` 将 `"rossi.toggle_favorite"` 路由至 `embedded_open(OpenEntryKind::ToggleFavorite, ...)`。
  - `register_rossi_extensions` 注册右键菜单项「加入 / 取消 Rossi 收藏」（图标 `star`，order `108`，`when("selection single !place")`）。
  - `handle_open_entry` 收到 `ToggleFavorite` 时：若为本地路径，发送事件 `{ "type": "toggleFavorite", "path", "name", "isDirectory" }`；若位于虚拟 `archive:` 内，则针对底层归档文件路径触发收藏切换；返回 `OpenEntryOutcome::Consumed`。
- **Flutter 侧（`skwir_file_view.dart` / `file_manager_surface.dart`）**：
  - `VenireSkwirFileViewBuilder` 新增 `onToggleFavorite: void Function(String path, String name, bool isDirectory)`。
  - `FileManagerSurface` 调用既有 `toggleLocalEntryFavorite(path:, name:, isDirectory:)` 并按返回结果弹出 `showSuccessToast(added ? t.shelfMenu.favoriteAdded(...) : t.shelfMenu.favoriteRemoved(...))`。

### 3. 视频直开与媒体扩展名对齐

- **`tools/skwir/view/src/rossi_penetration.rs`**：
  - `IMAGE_EXTENSIONS` 补齐 `"apng"`、`"wbp"`，与 `wulfperl::page_order` 对齐。
  - `VIDEO_EXTENSIONS` 补齐全部 15 种扩展名：`3g2, 3gp, avi, flv, m4v, mkv, mov, mp4, mpeg, mpg, nov, ogg, ogv, webm, wmv`。
  - `decide_filesystem_open` 对单视频文件返回 `OpenDecision::OpenInReader { source: path.to_path_buf(), initial_page_name: None, penetrated_from: None }`（与 `wulfperl` 一致：视频以自身为书源，而非像散图那样以父目录为书源）。
- **`tools/skwir/view/src/lib.rs`**：
  - `handle_open_entry` 在处理虚拟 `archive:` 内部条目时，将判断条件从 `is_image_path` 放宽为 `is_media_path`，使归档内视频也可直开阅读器。

### 4. `openFolderInNewTab` 设置同步

- **`embed.rs` / `shell.patch`**：
  - `OpenEntryOutcome` 新增 `OpenInNewTab(Location)`，`Shell::embedded_open` 收到后调用 `self.open_tab_embedded(dest, None, window, cx)`。
- **`tools/skwir/view/src/lib.rs`**：
  - `EmbeddedSkwirRoot` 新增 `open_folder_in_new_tab: Rc<Cell<bool>>`，支持初始化参数 `openFolderInNewTab` 及运行时 `setOptions` 动态更新。
  - 当 `open_folder_in_new_tab` 为 `true` 时：`OpenEntryKind::ForceEnterDir` 与 `OpenEntryKind::Default` 落入 `OpenDecision::NavigateDir(dir)` 均返回 `OpenEntryOutcome::OpenInNewTab(Location::from_path(dir))`。
- **Flutter 侧**：
  - `FileManagerSurface` 透传 `settings.openFolderInNewTab` 至 `buildSkwirFileView`，`_SkwirViewState` 在 `_options` 与 `didUpdateWidget` 中同步下发。

### 5. 阅读器上下本导航上下文（`bookNavigationJson`）

- **零重入借用的列表快照（`embed.rs` / `shell.patch`）**：
  - 新增 `PaneListingContext { directory: Option<PathBuf>, entries: Vec<PathBuf>, show_hidden: bool }`，作为参数直接传入 `OpenEntryCallback`，避免回调内部再次借用 `Entity<Shell>` 导致 GPUI 运行时 panic。
  - `Shell::pane_listing_context(pane_id)` 从 `ws.pane(pane_id)` 与 `self.presented_ui(pane_id)` 读取当前目录、`pane.sort.show_hidden` 以及 `ui.list.sorted` 对应的有序文件路径列表。
- **与 `wulfperl::BookNavigation` 1:1 兼容的 JSON 构造（`rossi_penetration.rs`）**：
  - 新增 `build_book_navigation_json(active_dir, visible_entries, activated, source, penetration_enabled, show_hidden_files) -> String`：
    - 精确匹配或按最长前缀匹配 `root_entry`，逐层构建穿透链 `frames`（含 `directory`、`entry`、`self_terminal`）。
    - 当 `visible_entries` 非空且命中 `root_entry` 时写入 `root_entries: Some(...)`，保留 Skwir 当前排序与筛选顺序；否则退化为 `root_entries: None`（仍保留穿透帧链与 `penetration` / `show_hidden_files`）。
    - `view` 字段严格对齐 `FileManagerViewState` serde 结构（`Compact` / `Name` / `Ascending` / `All` / `directories_first: true` / `show_hidden_files`）。
- **事件与路由透传（`lib.rs` / `skwir_file_view.dart` / `file_manager_surface.dart`）**：
  - `emit_open` 在 `"open"` 事件中附加 `"bookNavigationJson"` 字段。
  - `VenireSkwirFileViewBuilder.onOpenEntry` 扩展第 3 参数 `String? bookNavigationJson`，`FileManagerSurface._open` 透传给 `openFileManagerReader(context, source, page, navigationJson: navigationJson)`。

## Risks / Trade-offs

- **补丁维护成本**：`tools/skwir/shell.patch` 新增 `pane_listing_context`、`open_tab_embedded` 与 `rossi.toggle_favorite` 路由，升级 Skwir 上游时需重新验证 `-p1 -F0`；改动集中在 `Shell` 末尾嵌入辅助方法区，冲突面可控。
- **排序规则差异**：当用户在 Skwir 使用非名称排序（如修改时间、大小或标签分组）时，当前目录层由 `root_entries` 精确保序，而穿透后展开的子目录层由 `wulfperl` 按默认名称自然排序遍历，与原版行为接近且无额外跨进程状态耦合。
- **独立 `vendor/rossi` 兼容性**：`VenireSkwirFileViewBuilder` 仅由 `module_rossi` 注入，独立 Rossi 运行时 `bridge == null` 不受影响；但修改 `vendor/rossi` 须保持在 `venire` 分支。

## Migration Plan

按 `tasks.md` 顺序落地并运行全量验证（`prepare.py` -> `cargo test` -> `flutter test` -> `flutter analyze`），同步记录变更至 `openspec/changes/embed-skwir-file-manager/design.md` 与专属仓库补丁归档。
