# Ptilo NSH AST 迁移交接 · G 组（downloads / quick_review / web_media / gesture）

> 状态：**PARTIAL**（所有已迁移组件均已通过本组离线 `nsh check/build/test` 与浅深双主题/桌面移动截图验证；因共享工作树不改动公共导出、生成器、工作台宿主与全量门禁，未过 ADR-0006 完整集成门禁前保持 `PARTIAL`。）

## 1. 源与目标路径映射

### 1.1 已落盘独立适配器（仅写入 G 组自有功能目录，未改 `.gen.tsx` 或公共入口）

| 模块 | 源 Dart 文件 | 目标独立适配器 | 说明 |
| --- | --- | --- | --- |
| `downloads` | `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_thumbnail.dart` | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadThumbnailAdapter.tsx` | 本地文件→目录首图→HTTP 网络预览→占位 4 级降级、`isDownloadImagePath`、`onImageSize` 防过期回调、空任务与失败兜底 |
| `downloads` | `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_center_tools.dart`<br>`vendor/ptilo/flutter/lib/features/downloads/ptilo_download_batch_actions.dart`<br>`vendor/ptilo/flutter/lib/features/downloads/ptilo_downloads_view.dart`（状态胶囊/任务操作段） | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadProgressAndStatus.tsx`<br>`nsh/packages/venire-ui/src/components/downloads/ptilo_download_models.ts`<br>`nsh/packages/venire-ui/src/components/downloads/DownloadGlyph.tsx` | `PtiloDownloadStatusChip`、`PtiloDownloadCompactStatsBar`、`PtiloDownloadTaskStatusCard`、`PtiloDownloadConfirmDialog`、`PtiloDownloadSpeedMeter`、筛选/分组/字节格式化 |
| `downloads` | `vendor/ptilo/flutter/lib/features/downloads/ptilo_download_history_widgets.dart` | `nsh/packages/venire-ui/src/components/downloads/PtiloDownloadHistoryAdapter.tsx` | `PtiloDownloadHistoryControlsAdapter`、`PtiloDownloadHistoryTileAdapter`、时间格式化、本地可用/文件缺失/失败/已取消徽章与禁用重下保护 |
| `downloads` | `vendor/ptilo/flutter/lib/features/downloads/ptilo_save_while_reading.dart` | `nsh/packages/venire-ui/src/components/downloads/PtiloSaveWhileReadingAdapter.tsx` | `PtiloSaveWhileReadingSettingsSectionAdapter`、站点归一化去重与 `(sourceId, enabled)` 切换回调 |
| `quick_review` | `vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_chrome.dart`<br>`vendor/ptilo/flutter/lib/features/quick_review/ptilo_quick_review_control_dial.dart` | `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx`<br>`nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` | `PtiloQuickReviewHeaderAdapter`（计数徽章+线性进度条）、`PtiloQuickReviewStartCardAdapter`（错误横幅+重试切换）、`PtiloQuickReviewControlDialAdapter`（5 槽位可用性门禁+JSON 范围裁剪） |
| `web_media` | `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_models.dart`<br>`vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_browser.dart`<br>`vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_tab_view.dart`<br>`vendor/ptilo/flutter/lib/features/web_media/ptilo_browser_bubble.dart`（URL 守卫） | `nsh/packages/venire-ui/src/components/web_media/ptilo_web_media_models.ts`<br>`nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx` | `PtiloBrowserUnavailableStateAdapter`、`PtiloWebMediaRejectionDialogAdapter`、`PtiloBrowserTabViewAdapter`（首次激活懒挂载、切离保留、URL `userInfo` 拦截、`_sending` 重入防抖与瞬时 header 释放） |
| `gesture` | `vendor/ptilo/flutter/lib/features/gesture/ptilo_gesture_commands.dart` | `nsh/packages/venire-ui/src/components/gesture/PtiloGestureCommandsAdapter.tsx` | 8 项内置手势命令、`defaultPtiloGestureEngineConfig()`（阈值 0.78）、`activeScopes`、空/有作品分发与提示文案、`PtiloGestureCommandLayerAdapter` |

### 1.2 本组独立规则、测试与截图目录

- 独立规则函数与样本：`nsh/migration/ptilo_ast/lanes/G/rule_samples.ts`（规则 `G-1`~`G-4`：缩略图、边看边存、线性进度条、快速回顾轮盘）
- 基线失败/缺口审计：`nsh/migration/ptilo_ast/lanes/G/BaselineAuditApp.tsx`、`BaselineAudit.test.tsx`
- 交互与边界单测：`nsh/migration/ptilo_ast/lanes/G/App.tsx`、`LaneG.test.tsx`
- 浅深双主题与桌面/移动截图脚本：`nsh/migration/ptilo_ast/lanes/G/capture.tsx`、`capture_runner.tsx`、`capture.sh`、`screenshots/*.png`

## 2. 结构、行为、视觉计数（分开列示）

- **G 组总范围（`out/agent-files.json`）**：23 个 Dart 源文件，1091 个 AST 节点（生成物基线 `implemented=0 / structural=192 / unresolved=899`）。
- **结构（Structural / Adapter 覆盖）**：
  - 10 / 23 个 G 组源文件的核心叶组件与状态容器已提供独立 NSH 适配器实现（对应 14 个核心组件导出，覆盖 `out/bulk-coverage.jsonl` 中对应组件的 224 个源节点语义，含 4 条待主负责人注册的独立生成规则 `G-1`~`G-4`）。
  - 剩余 13 个偏页面/向导/存储面板/画布型文件待后续轮次接入（见第 5 节）。
- **行为（Behavioral 验证）**：
  - `BaselineAudit.test.tsx`：1 / 1 通过（验证未修改 `.gen.tsx` 的 7 处占位符与默认隐藏缺口）。
  - `LaneG.test.tsx`：7 / 7 通过（含纯逻辑、缩略图降级、进度条/状态提示、空值/错误/重试/取消/二次确认删除隔离回调、历史控制与边看边存、快速回顾错误与轮盘门禁、网页媒体懒挂载与 header 释放、手势命令 8 动作与空作品保护、4 条独立规则正反样本）。
  - 总计：**8 / 8 通过，0 失败**（所有操作均使用内存隔离样本，未触发任何真实网络下载或磁盘删除）。
- **视觉（Visual 实拍核验）**：
  - 8 张真实 NSH Headless 截图（桌面暗/亮 × 3 页 = 6 张，移动暗 × 2 页 = 2 张），对照 `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/{tab-downloads,downloads-3,downloads-4,tab-quickReview,tab-browser}.png`。
  - 已核验差异与修复：首轮移动端截图暴露窄屏下卡片标题被状态胶囊挤压，已修复 `minWidth: 0` + `flexWrap: "wrap"` 并重拍复验。
  - 已知视觉差异（未过像素对比门禁，保持 `PARTIAL`）：
    1. 本组离线截图以合成色块占位替代真实 Pixiv 磁盘缩略图（避免依赖本机真实下载文件）；
    2. `PtiloDownloadsView` 顶栏（`PtiloTopBarPageHost`）与作品瀑布流（`buildPtiloArtworkFeedSliver`）属于跨组共享宿主/发现组件，本组不修改。

## 3. Rust RPC 调用链核查与阻塞说明

本组仅使用隔离数据验证 UI 与回调契约，未改动工作台或原生桥接。核查 `out/rpc-catalog.json` 中 G 组相关 Rust RPC 方法如下：

| 领域 | Rust RPC 方法 | Dart 调用链 | 接入状态与原因 |
| --- | --- | --- | --- |
| `downloads` | `download.summarize_queue`, `download.plan_path`, `download.illust`, `download.novel`, `download.novels`, `download.default_dir`, `download.local_pages`, `download.get_work_metadata`, `download.save_work_metadata`, `download.find_shared_asset`, `download.register_shared_asset`, `download.roots.*`, `download.migration.*`, `download.nomedia.*` | `PtiloDownloadsView` / `PtiloDownloadStoragePanel` → `PtiloWorkspaceController` → `PtiloCoreClient` (`bridges/ptilo_bridge/lib/src/ptilo_core_client_downloads.dart`, `ptilo_core_client_download_roots_ext.dart`, `ptilo_core_client_rust_ext.dart`) → `PtiloCoreTransport.invoke` | **未直连 NSH 宿主**：共享工作树禁止修改 `nsh/workbench/src/ptiloBackend.ts` 与 `rpc/`；待主负责人统一注册到 `workbench` 的 `PtiloBackend.dispatchJson` 并通过安全沙箱目录测试。 |
| `quick_review` | `quick_review.page_state`, `quick_review.start`, `quick_review.advance`, `quick_review.start_batch`, `quick_review.previous_batch`, `quick_review.next_saved_batch`, `quick_review.end_batch`, `quick_review.mark`, `quick_review.mark_batch_read`, `quick_review.undo`, `quick_review.save_viewport`, `quick_review.save_preferences`, `quick_review.mark_seen`, `quick_review.load`, `quick_review.save`, `quick_review.reset` | `PtiloQuickReviewPage` / `_PtiloQuickReviewPageActions` → `QuickReviewController` → `PtiloCoreClientRustExtensions._invokeDataMap` (`bridges/ptilo_bridge/lib/src/ptilo_core_client_rust_ext.dart:15`) | **未直连 NSH 宿主**：同上，需主负责人统一接线工作台状态与 `accountId` 注入。 |
| `gesture` | `gesture.templates`, `gesture.config.get`, `gesture.config.set`, `gesture.preview`, `gesture.recognize` | `PtiloGestureBackend` (`ptilo_gesture_commands.dart:141-251`) → `PtiloCoreClient` (`bridges/ptilo_bridge/lib/src/ptilo_core_client.dart:785-846`) → `PtiloCoreTransport.invoke` | **未直连 NSH 宿主**：手势轨迹采集依赖原生 `VenireGestureCommandHost` 指针捕获与 `PtiloSettingsStore` (`settings.get`/`settings.set`)，待主负责人接入宿主层。 |
| `web_media` | 无直接 Rust RPC（依赖 `Otoban` / `VenireBrowser` 原生 WebView 与 `DownloadMediaRequest`） | `PtiloBrowserBubble` / `PtiloBrowserTabView` → `VenireBrowser` / `PtiloWorkspaceController.openBubbleDetail` | **只读详情链限制**：`openBubbleDetail` 进入图片详情调用链，按排除规则只读并保留回调边界；原生 WebView 由宿主/Otoban 扩展提供。 |

## 4. 可复现离线验证命令

```sh
cd nsh/migration/ptilo_ast/lanes/G
nsh check --offline
nsh build --offline
nsh test --offline --target macos --headless
./capture.sh
```

## 5. 未接线父节点与下步交接

### 未接线父节点（共享/跨组只读）
- `nsh/packages/venire-ui/src/index.ts`（公共 UI 出口：待主负责人登记导出）
- `nsh/packages/site-shell/src/workspace/ptilo_workspace_surfaces.gen.tsx` / `ptilo_workspace_frame.gen.tsx`（M 组共享工作区容器）
- `nsh/packages/venire-ui/src/components/detail/*`（图片详情链，独占只读；`onOpenDetail` 仅保留参数回调）
- `nsh/packages/venire-ui/src/components/settings/*`（A 组：`PtiloSaveWhileReadingSettingsSectionAdapter`、`PtiloQuickReviewControlDial` 自定义卡片由设置页引用）

### G 组剩余待迁移文件（13 个）
1. `downloads/ptilo_download_automation_section.dart`（41 节点）
2. `downloads/ptilo_download_path_planner_widgets.dart`（50 节点） & `ptilo_download_path_planner_card.dart`（126 节点）
3. `downloads/ptilo_download_storage_tiles.dart`（63 节点） & `ptilo_download_storage_panel.dart`（83 节点）
4. `downloads/ptilo_download_migration_wizard_dialog.dart`（56 节点）
5. `downloads/ptilo_downloads_view.dart`（83 节点，整页容器，依赖顶栏与瀑布流共享组件）
6. `quick_review/ptilo_scoped_quick_review.dart`（5 节点）、`ptilo_quick_review_page_actions.dart`（12 节点）、`ptilo_quick_review_page.dart`（38 节点）
7. `quick_review/ptilo_stack_review_playground_pane.dart`（81 节点） & `ptilo_quick_review_stage.dart`（89 节点）
8. `web_media/ptilo_browser_bubble.dart`（9 节点，桌面/紧凑全屏浮层动作与 `openBubbleDetail` 交接）
