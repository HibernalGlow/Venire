> 当前源码在 HibernalGlow/skwir 的 `venire` 分支。本文及配套设计和任务中的补丁与旧路径只记录迁移前的实现。现行构建和维护方式见[迁移说明](../migrate-skwir-to-fork/design.md)及[文件对照表](../migrate-skwir-to-fork/migration.md)。

## Why
内嵌版 Skwir（v0.11.0 + 现有解耦补丁）已覆盖 Rossi 原版 `FileManagerCard` + `wulfperl` 的绝大部分通用文件管理、TagSpaces 侧车评分/标签、搜索与智能穿透能力，但在与 Rossi 工作区及阅读器深度耦合的 5 项交互上仍存在功能缺口：从收藏/历史卡片新开页签、右键直接加入/取消 Rossi 本地收藏、直接用阅读器打开视频及别名图片格式、同步「默认在新页签打开文件夹」设置、以及向阅读器传递上下本导航上下文（`bookNavigationJson`）。

## What Changes
- **跨卡片新页签联动**：将 `FileManagerSurface`（原生 Skwir 路径）接入 `FileManagerTabBridge`，在 Skwir 嵌入层新增 `openTab` 命令，使收藏/历史卡片的「在文件管理新页签打开」能在 Skwir 新建标签页并自动定位选中目标文件。
- **Rossi 本地收藏联动**：在 Skwir 右键菜单注册 `rossi.toggle_favorite`（「加入 / 取消 Rossi 收藏」），经事件回传至 `FileManagerSurface` 调用 `toggleLocalEntryFavorite` 并弹出提示。
- **视频与别名图片直开阅读器**：对齐 `wulfperl::page_order` 的图片（补齐 `apng`、`wbp`）与视频（补齐全部 15 种扩展名，含 `.nov`）清单；支持本地单视频文件及虚拟 `archive:` 内视频直接由 Rossi 阅读器打开。
- **`openFolderInNewTab` 设置同步**：将 Rossi 的 `FileManagerSettingState.openFolderInNewTab` 同步至内嵌 Skwir，非穿透目录及强制进入目录在开启该设置时改由新标签页打开。
- **上下本导航上下文透传**：激活媒体/归档/穿透目录时，在 Skwir 嵌入侧读取当前面板有序文件列表与隐藏项状态，生成与 `wulfperl::BookNavigation` 兼容的 `bookNavigationJson` 并经 `openFileManagerReader(..., navigationJson: ...)` 传入阅读器。

## Capabilities
### Modified Capabilities
- module-integration

## Impact
涉及 `tools/skwir/embed.rs`、`tools/skwir/shell.patch`、`tools/skwir/view/src/{lib.rs,rossi_penetration.rs}`、`flutter/modules/module_rossi/lib/src/skwir_file_view.dart`、`vendor/rossi/lib/service/venire_workspace_scope.dart`、`vendor/rossi/lib/workspace/widgets/cards/file_manager_surface.dart` 及配套 Rust / Flutter 单元测试。保持上游 Skwir 源码零直接改写（仅通过 `tools/skwir/*.patch` 以 `-p1 -F0` 应用）。

## 范围外（out of scope）
- 不在 Skwir 内复刻原版 Flutter 专属视图（瀑布流 Masonry / 信息流 Stream / 马赛克拼图 Mosaic）与内联预览抽屉（由 Skwir 原生 List/Grid/Tree/Columns/Preview/Properties 替代）。
- 不新增独立 Flutter 标签/评分编辑 UI（继续由 Skwir 原生 TagSpaces 侧车与词典承担）。
- 不涉及 Windows / iOS 原生宿主或独立 Rossi 应用的原生依赖引入。
