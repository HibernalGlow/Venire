# Design

## Context

下载根目录由 Rust 注册表维护，Android 平台能力通过 `FreyaStorageBridge` 提供。Ptilo 的留存页已有顶部布局动作、作品瀑布流和标准信息流。

## Goals / Non-Goals

**Goals:** SAF 结果明确反馈；MediaStore 可建立公共目录；下载中心在顶部工作区切换标准瀑布流和信息流。

**Non-Goals:** 修改文件传输与任务持久化模型；改动 `venire.DESIGN` 的 token 或 locked 决策。

## Decisions

- SAF picker 返回后先检查 `permissionOk`，取消时及时清除忙碌状态，成功注册后刷新下载根快照。
- MediaStore 的下载目录用临时 pending 文档触发目录创建并立即删除，避免留下探测文件；低于 Android 10 时使用公开 Download 路径创建目录。
- `FlutterEngineGroup` 在 `FlutterActivity.configureFlutterEngine` 前启动 Dart。`FreyaStorageBridge` 因此在 `provideFlutterEngine` 返回前先挂载一次，并在 Activity 完成其他宿主注册后重新挂载，覆盖启动时序并确保最终 channel handler 不被替换。
- 下载页复用留存页布局动作和作品流。点按切换 masonry / stream，长按调整密度。下载页没有时间轴分组，密度面板不展示或重置时间轴设置。
- 以 downloads 作为布局持久化键。保留工作区自定义排序和隐藏偏好，首次使用时布局动作排在页面操作首位。

## Ptilo 修改边界与补丁清单

路径相对 `vendor/ptilo/flutter/lib/`。下载与留存的顶部动作和卡片均由 Ptilo 内部页面创建，外部壳没有注入入口。本次在 Ptilo 专属仓库提取共用函数，卡片通过可选适配器接入下载操作。外置补丁清单为空，未新增应用壳、Rust 接口或跨模块依赖。

- `features/library/ptilo_keep_view.dart` 的 `_buildContent` 将布局动作和内容区域提取到 `features/discover/ptilo_feed_layout_action.dart` 的 `ptiloFeedLayoutAction` 和 `features/discover/ptilo_artwork_feed.dart` 的 `buildPtiloArtworkFeedSliver`。沿用 `PtiloSliverMasonryGrid`、`PtiloOverlayArtworkCard` 与 `buildPtiloStandardSocialFeedSliver`。
- `features/downloads/ptilo_downloads_view.dart` 的 `_buildContent` 与 `_buildFeed` 接入以上入口，删除本变更曾新增的 `features/downloads/ptilo_download_feed_views.dart` 及独立画廊和重复任务网格。保留原来的状态、站点和分组筛选。`_syncQueueFromRust` 忽略上一次筛选的迟到结果。
- `features/dialogs/ptilo_feed_density_popover.dart` 的 `showPtiloFeedDensityPopover` 和 `PtiloFeedDensityPanel` 支持关闭时间轴区域。其他页面沿用默认行为。
- `workspace/ptilo_workspace_controller_actions.dart` 的 `_downloadWorkKey` 和 `downloadFeedArtwork` 复用 `resolveArtworkForDownloadTask` 的离线数据映射。`layoutModeFor` 和 `workspace/ptilo_workspace_hydration.dart` 的 `_hydrateWorkspace` 接入 downloads，沿用 Rust feed.layout.get/set。
- `features/discover/ptilo_feed_card_adapter.dart` 的 `PtiloFeedCardAdapter` 通过同目录 `ptilo_feed_cards.dart` 的 `PtiloOverlayArtworkCard`、`ptilo_social_feed_layout.dart` 的 `buildPtiloStandardSocialFeedSliver`、`ptilo_social_post_card.dart` 的 `PtiloSocialIllustPost` 和 `PtiloCompactSocialPostTile`、`ptilo_social_post_media.dart` 的 `_SocialPostMedia` 注入预览、菜单和文件拖放。
- `features/detail/ptilo_context_menu_and_ugoira.dart` 的 `PtiloSceneContextMenuRegion._showMenu` 保留原手势防重入。`features/downloads/ptilo_download_center_tools.dart` 的 `showPtiloDownloadTaskMenu` 保留单任务控制。`features/downloads/ptilo_download_thumbnail.dart` 的 `PtiloDownloadThumbnail` 回传图片尺寸。
- Ptilo 接入记录位于 `vendor/ptilo/docs/DOWNLOAD_CENTER_FEED.md`。页面测试位于 `vendor/ptilo/flutter/test/media-reader/ptilo_download_feed_test.dart`。

## Risks / Trade-offs

- SAF provider 对持久授权支持不一致 → 注册前读取宿主返回的授权检查结果，并显示失败原因。
- 同一作品可下载多次。按任务 ID 生成卡片键，保留原作品 ID 打开详情。
- Android 9 及更低版本依赖系统外部存储权限策略 → 目录创建失败时返回明确错误。

## Migration Plan

无需数据迁移。更新应用后重新打开下载设置即可使用新操作，既有下载根注册表保持兼容。
