## 1. Skwir 嵌入接口与上游补丁（宿主无关化）
- [x] 1.1 更新 `tools/skwir/embed.rs`：重构为宿主无关插件接口（`OpenEntryKind::Default { force_enter }` + `OpenEntryKind::Custom(String)`、`OpenEntryOutcome::OpenInNewTab(Location)`、`PaneListingContext`、`OpenEntryCallback` 上下文参数及 `EmbeddedHandle::open_tab`）
- [x] 1.2 更新 `tools/skwir/shell.patch`：在 `Shell` 中宿主无关地将未注册内置命令透传为 `OpenEntryKind::Custom(name)`、处理 `OpenInNewTab`、实现 `pane_listing_context` 与 `open_tab_embedded`，并通过 `python3 tools/skwir/prepare.py` 验证 `-p1 -F0` 干净应用

## 2. Rossi 模块化插件层（`tools/skwir/view/src/`）
- [x] 2.1 更新 `tools/skwir/view/src/rossi_penetration.rs`：补齐 `apng`/`wbp` 与 15 种视频扩展名（含 `.nov`），支持单视频直开阅读器
- [x] 2.2 新增 `tools/skwir/view/src/rossi_book_nav.rs`：独立模块实现 `build_book_navigation_json`（与 `wulfperl::BookNavigation` 1:1 兼容，改用 `serde_json::json!` 零额外依赖）
- [x] 2.3 新增 `tools/skwir/view/src/rossi_plugin.rs`：独立封装 Rossi 菜单注册（含「加入 / 取消 Rossi 收藏」）、`RossiPluginOptions`、`RossiHostEvent` 与纯函数 `handle_entry`（含 `openFolderInNewTab`、`archive:` 内视频直开、`bookNavigationJson`、`toggleFavorite`）
- [x] 2.4 精简 `tools/skwir/view/src/lib.rs` 为薄 GPUI/C-ABI 宿主适配层，委托 `rossi_plugin`，并新增 `"openTab"` 命令（支持文件拆分目录 + `wait_reveal` 定位）

## 3. Flutter 桥接与 `FileManagerSurface`
- [x] 3.1 更新 `vendor/rossi/lib/service/venire_workspace_scope.dart` 扩展 `VenireSkwirFileViewBuilder` 签名（保持 `vendor/rossi` 零原生依赖）
- [x] 3.2 更新 `flutter/modules/module_rossi/lib/src/skwir_file_view.dart`：同步 `openFolderInNewTab`、提供 `openTab` opener 回调、转发 `toggleFavorite` 与 `bookNavigationJson`
- [x] 3.3 更新 `vendor/rossi/lib/workspace/widgets/cards/file_manager_surface.dart`：挂载/注销 `FileManagerTabBridge`、接入 `toggleLocalEntryFavorite` 与 Toast、透传 `openFolderInNewTab` 与 `navigationJson`

## 4. 单元测试与验证
- [x] 4.1 补充 `tools/skwir/view/src/rossi_penetration.rs`、`rossi_book_nav.rs`、`rossi_plugin.rs` 单元测试
- [x] 4.2 补充 `flutter/modules/module_rossi/test/skwir_file_view_test.dart` 测试（`openFolderInNewTab`、`openTab` 命令、`toggleFavorite` 事件、`bookNavigationJson` 透传与注销清理）
- [x] 4.3 通过 Paseo 终端完成全量验证：
  - `python3 tools/skwir/prepare.py`：exit 0（`-p1 -F0`，`build/skwir/5eed5a6db51ed16fe9`）
  - `flutter test flutter/modules/module_rossi/test/skwir_file_view_test.dart`：**3 passed, 0 failed**
  - `flutter analyze`：本次修改的 4 个文件**零错误零警告**（仅 `module_rossi.dart:3:1` 既有 `deprecated_member_use` info）
  - `cargo test -p skwir-macos-view`：**16 passed, 0 failed**（已修复 `rossi_book_nav.rs` 未声明 `serde` 依赖导致的编译错误）
  - `cargo test -p skwir-ui`：**1004 passed, 9 failed, 2 ignored**（9 个失败均为 `skwir-ui` 上游既有全局状态/locale 测试，与本次改动无关）
- [ ] 4.4 视需要同步更新 `openspec/changes/embed-skwir-file-manager/{design,tasks}.md` 与 `Wulfperl` 补丁归档
