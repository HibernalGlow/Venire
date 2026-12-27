# 全屏气泡的交互与集成

## 交互

主界面打开气泡时，内容占满原有可用区域。手机端在安全区上沿叠加把手，原有页面控件保留。桌面和平板沿用侧栏。点其他段直接选中对应页面，点当前段管理，双击当前段进入悬浮窗，长按对应段打开菜单。可下拉收起或上推关闭。分段多于可用宽度时横向滚动并跟随当前项。

单个气泡显示 40 × 4 dp 白条。多气泡按工作区顺序使用 44 dp 间距，普通段为 32 × 4 dp，当前段扩大到 40 × 8 dp 并显示白色中心线。颜色由已持久化的工作区 ID 决定，映射到公共调色板的两个色相。关闭相邻气泡或恢复会话不会重新分配颜色。有限调色板可能重复，可结合位置和长按菜单识别。无封面读取、网络请求或新增持久化字段。

把手与页面的切换使用公共动效时长，保留页面实例，支持连续点按、减少动效和关闭动效。处于顶缘的可拖动细条需要独立的手势和绘制区域，沿用公共按钮组呈现展开态的操作。把手以外的点击交还原页面。

## 文件与符号

- `core/venire_bubbles_core/src/engine.rs` 的 `BubbleEngine::{select_workspace, select_in_mode, open_artist, open_novel, open_novel_series, open_special_panel, open_or_focus}` 负责打开、选中和收起旧操作栏。`src/ffi.rs` 的 `EngineCommand::OpenNovelSeries` 使用 `default_fullscreen`。命令结构和绑定接口保持兼容。
- `flutter/packages/venire_workspace_bubbles/lib/venire_workspace_bubbles.dart` 导出公共组件。以下路径相对该包的 `lib/src/`。
- `bubble_controller.dart` 的 `openNovelSeries` 与 `bubble_controller_fallback.dart` 中已有的 `_openArtistDart`、`_openNovelDart`、`_openNovelSeriesDart`、`_openSpecialPanelDart`、`_openOrFocusDart`、`_selectWorkspaceDart` 对齐原生默认值与复用行为。
- `workspace_floating_stage.dart` 的 `_WorkspaceFloatingStageState.build` 与 `_FullscreenWorkspaceBodyState` 负责全屏叠放、宿主操作权和保活切换。 `workspace_bubble_bar_overlay.dart` 的 `_WorkspaceBubbleBarOverlayState.build` 避免手机重复显示角落入口。
- `workspace_dynamic_island.dart` 的 `WorkspaceIslandPresentation`、`WorkspaceFullscreenIslandHandle` 与 `WorkspaceDynamicIsland` 分别管理展示偏好、全屏把手和主动悬浮后的面板。`workspace_island_segments.dart` 的 `_WorkspaceIslandSegmentsState.build`、`_revealSelection` 和 `_WorkspaceSegmentState._tones/build` 负责分段、定位、配色与无障碍操作。

## Ptilo 适配与补丁清单

Ptilo 独立仓库的[接入记录](../../../vendor/ptilo/docs/WORKSPACE_FULLSCREEN_SEGMENTS.md)与本变更配套。业务入口显式指定窗口模式，公共插件无法撤销调用参数或移除宿主内部按钮。修改限于现有适配层和共享包，未创建外部补丁文件，未修改上游镜像。以下路径相对 `vendor/ptilo/flutter/lib/`。

| 文件 | 改动边界 |
| --- | --- |
| `workspace/ptilo_workspace_frame.dart` | `_buildGallery` 的普通入口和角落入口互斥 |
| `workspace/ptilo_workspace_surfaces.dart`、`workspace/ptilo_workspace_sites.dart` | `_buildRetainedSurfaces`、`_buildStandaloneBubbleStage` 接入偏好和选中回调 |
| `workspace/ptilo_interactive_workspace.dart`、`workspace/ptilo_workspace_navigation.dart`、`workspace/ptilo_workspace_tab_details.dart` | 复用 `_selectAndHydrateBubble`，移动 `_openTagSearch`、`_openTagSearchInBubble`、`_openSpecialPanelOrTab` 和原 `_PtiloWorkspaceRuntimeSnapshot`、`_PtiloDetailTabEntry`、`_PtiloTabDetailStack` |
| `workspace/ptilo_workspace_sync_actions.dart` | `openArtistBubble`、`openNovelBubble`、`pinArtworkToBubble` |
| `workspace/ptilo_workspace_search_bubbles.dart` | `openTelegramMessageBubble`、`selectTelegramSearchBubble`、`openTelegramProfileBubble`、`openDetailTagSearch`、`openPixivArtistSearch` |
| `workspace/ptilo_special_panel_bubble_actions.dart`、`features/reader/ptilo_novel_workspace_view.dart` | `build` 中宿主接管的窗口操作和小说入口 |
| `features/detail/ptilo_artist_workspace.dart`、`features/discover/ptilo_recommended_artists_store.dart`、`features/web_media/ptilo_browser_bubble.dart` | `_openSearch`、`showPtiloArtistRecommendations`、`openPtiloBrowserBubble` |
| `features/search/ptilo_search_interaction.dart`、`features/search/ptilo_search_view.dart`、`features/search/ptilo_search_header.dart` | `_saveCurrentSearchToBubble`、`_buildContent` 与 `_buildSearchHeader` 中的筛选注册与气泡操作去重 |
| `features/search/ptilo_search_type_controls.dart`、`features/search/ptilo_search_bar_and_controls.dart` | `PtiloSearchTypeSwitcher.build` 和 `_PtiloSearchBarState._buildContents` 的窄屏入口 |
| `features/settings/ptilo_settings_navigation_live_stage.dart`、`features/settings/ptilo_settings_navigation_workspaces.dart`、`features/settings/ptilo_settings_search_index.dart` | `_buildStage`、`_workspaceIslandOptions` 与 `_settingsEntries` 的 `navigation.workspaceIslandPresentation` 选项 |
| `features/settings/ptilo_settings_schema_part_d.dart` | `kPtiloSettingsSchemaPartD` 中的展示偏好条目。运行时经 `PtiloSettingsStore` 读写该键，缺省值为 `pill` |

## 验证范围

Rust 核心的 `src/lib.rs` 测试与共享包的 `rust_ffi_and_widgets_test.dart` 覆盖窗口状态和实际绑定。共享包的 `workspace_island_segments_test.dart`、`workspace_dynamic_island_test.dart` 覆盖分段点按、溢出、恢复、减少动效、关闭动画、窗口操作和角落入口互斥。`bubble_drag_dismiss_test.dart` 覆盖拖动，`workspace_island_motion_capture_test.dart` 仅用于显式悬浮时的面板展开。

Ptilo 的 `test/workspace-navigation/ptilo_fullscreen_workspace_test.dart` 使用实际页面组件，采集设置、搜索、本地榜单、设置的连续切换。原始帧每 20 ms 采样，GIF 延长了静止停留以便观察。46 帧中，每次切换在把手区域单独提取亮色轮廓，均可分辨 12 种形状。[局部动图](../../../docs/parity/screenshots/workspace_island_motion/segmented-switch.gif)与[全屏动图](../../../docs/parity/screenshots/workspace_island_motion/segmented-switch-full.gif)来自同一序列。入口测试包括 `workspace-navigation/ptilo_bubble_pop_out_actions_test.dart`、`workspace-navigation/ptilo_floating_bubble_and_sidebar_embed_test.dart`、`artwork-detail/ptilo_artist_cross_platform_identity_test.dart`、`sites-platforms/ptilo_telegram_search_bubbles_test.dart` 和 `discovery-search/ptilo_search_full_parity_test.dart` 中的搜索宽度用例。

同一全屏测试文件还验证导航编辑区默认选中小白条，并检查两种选择的 `settings.set` 参数。搜索回归测试中的 `_pumpSearchApp` 使用真实视口尺寸和翻译环境，`_FakeLiveSearchTransport.invoke` 依照 Rust 的 `search.autocomplete` 返回列表。日期筛选和本地筛选分别通过顶部动作与结果菜单进入。

尚未采集真机性能与 CMP 对照图。`workspace.bubbles_and_artist_host` 保持 `PARTIAL`。
