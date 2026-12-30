# NSH-52 全量 Dart 业务代码盘点清单（`flutter/packages` 与 `flutter/modules` 归属标注）

- **Task ID**: `NSH-52`
- **Round / Sender**: `r213d_hel` -> `coordinator`
- **Date**: `2026-12-30`
- **Repo HEAD**: `feb5df46` (`feat/nsh-ui-migration`, `2026-12-30 21:32:45 +0800`)
- **Mode**: **只读盘点**（未修改、移动或删除任何 `flutter/`、`vendor/`、共享热点文件；未执行 `git add` / `git commit`）
- **Scope**: `flutter/packages/`（35 个目录，`665` Dart / `494` `lib/` / `162,911` `lib/` LOC）与 `flutter/modules/`（5 个目录，`94` Dart / `76` `lib/` / `17,987` `lib/` LOC），合计 **40 个目录 / 759 Dart 文件 / 570 `lib/` 文件 / 180,898 `lib/` LOC**。

> **归属标签约定**：
> - `Rust Core`：业务状态、数据合并/过滤/排序/分页、协议解析、采集/下载/同步、手势识别等应下沉框架无关 Rust Core。
> - `NSH UI`：纯布局、视觉令牌、动画、交互壳层，留在 NSH TSX（`nsh/packages/venire-ui/` + `nsh-m3 0.3.3`）。
> - `Platform Adapter`：窗口、文件系统、Keychain、拖拽、原生 WebView/GPUI/AVFoundation 等宿主能力。
> - `可删除重复实现`：已有 Rust 实现或重复 Controller 同步逻辑，可分阶段退役（老版 Flutter 继续通过 `*_frb` 薄适配层复用同一 Core）。

---

## 1. 现有 Rust Core 与 NSH 扩展盘点锚点

| `core/` 目录 | Cargo crate 名 | `.rs` 文件数 | 说明 / 现有 NSH 绑定 |
| --- | --- | ---: | --- |
| `core/freya_core` | `freya_core` | 10 | Freya 共享存储与配置核心 |
| `core/freya_download_core` | `freya_download_core` | 9 | 跨应用下载索引与原子落盘 |
| `core/ptilo_rust` -> `../vendor/ptilo/rust` | `ptilo_rust` | 298 | Ptilo 业务后端主库 |
| `core/rossi_rust` -> `../vendor/rossi/rust` | `windcore` | 378 | Rossi / Breeze 漫画阅读器后端 |
| `core/venire_bubbles_core` | `venire_bubbles_core` | 9 | 对应 `nsh/workbench/ext/venire-bubbles-nshm` |
| `core/venire_cli_core` | `venire-cli-core` | 8 | CLI 共享核心 |
| `core/venire_media_core` | `venire_media_core` | 5 | 媒体核心（含缩略图/缓存相关） |
| `core/venire_model_runtime` | `venire-model-runtime` | 4 | 端侧模型运行时调度 |
| `core/venire_novel_core` | `venire_novel_core` | 13 | 对应 `nsh/workbench/ext/venire-novel-nshm` |
| `core/venire_plugin_host` | `venire_plugin_host` | 7 | 插件宿主与权限隔离 |
| `core/venire_social_core` | `venire_social_core` | 9 | 社交/消息聚合核心 |
| `core/venire_source_core` | `venire_source_core` | 9 | 统一内容源契约与适配 |
| `core/venire_state_core` | `venire_state_core` | 19 | Crux 状态运行时，对应 `nsh/workbench/ext/venire-state-nshm` |
| `core/venire_sync_core` | `venire-sync-core` | 3 | 同步校验与合并核心 |
| `core/venire_timeline_core` | `venire_timeline_core` | 4 | 时间线、筛选与分页游标核心 |
| `core/venire_translation_core` | `venire-translation-core` | 6 | 翻译调度核心 |
| `core/venire_twikit_adapter` | `venire_twikit_adapter` | 4 | X/Twikit 协议适配 |
| `core/venire_xqt_transport` | `venire_xqt_transport` | 16 | X/社交网络传输层 |

现有 `nsh/workbench/ext/`：`venire-bubbles-nshm`、`venire-novel-nshm`、`venire-ptilo-native`、`venire-quill-native`、`venire-reader`、`venire-skwir-native`、`venire-state-nshm`、`venire-wulfperl-ffi`、`venire-wulfperl-native`。

---

## 2. `flutter/modules/` 全量盘点（5 模块 / 76 `lib/` / 17,987 LOC）

| 模块 | Dart (all/lib/test) | `lib/` LOC | FRB | 主归属（含混合拆分） | 目标 Rust Core | NSH 对应实现 / 路径 | 关联卡 |
| --- | :---: | ---: | :---: | --- | --- | --- | --- |
| `module_prisma` | 71 / 61 / 10 | 13,787 | - | `Rust Core` + `可删除重复实现` + `NSH UI` | `ptilo_rust` + `venire_source_core` | `nsh/packages/venire-ui/src/components/sites/`、`nsh/workbench/ext/venire-ptilo-native` | `NSH-47` |
| `module_fushi` | 8 / 6 / 2 | 2,330 | - | `NSH UI` + `Rust Core` | `venire_novel_core` | `nsh/workbench/ext/venire-novel-nshm`、`nsh/packages/reader-kit/` | `NSH-46` |
| `module_rossi` | 9 / 5 / 4 | 1,801 | 局部 (`rossi_qjs_plugin_host.dart`) | `Platform Adapter` + `Rust Core` | `rossi_rust` (`windcore`) + `venire_plugin_host` | `nsh/workbench/ext/venire-reader`、`nsh/workbench/ext/venire-skwir-native` | `NSH-43` `NSH-50` |
| `module_novel` | 2 / 1 / 1 | 61 | - | `NSH UI`（装配薄壳） | `venire_novel_core` | `nsh/workbench/ext/venire-novel-nshm` | `NSH-46` |
| `module_ptilo` | 4 / 3 / 1 | 8 | - | `可删除重复实现`（纯导出占位） | `ptilo_rust` | `nsh/workbench/pages/Ptilo*Page.tsx` | `NSH-43` `NSH-44` |

**关键文件与类标注**：
- `module_prisma`：
  - `lib/src/creator_ui/creator_profile_page.dart` (`CreatorProfilePage`, 989 LOC) -> `NSH UI` + `Platform Adapter`（页面壳留在 TSX，分页/筛选/状态下沉 `ptilo_rust` / `venire_timeline_core`）。
  - `lib/src/creator_ui/creator_list_page.dart` (`CreatorListWorkFavorites`, `CreatorListPage`, 980 LOC) -> `NSH UI` + `Rust Core`。
  - `lib/src/prisma_port/shim/app_settings.dart` (`AppSettings`, 698 LOC) -> `可删除重复实现`（迁移至 `freya_core` + `venire_state_core` 设置 Schema）。
  - `lib/src/pawchive_source_adapter.dart` (`PawchiveSourceAdapter`, 674 LOC) -> `Rust Core`（`ptilo_rust` + `venire_source_core`，逐步退役 Dart 运行时）。
- `module_fushi`：
  - `lib/src/fushi_novel_reader_view.dart` (`FushiNovelPage`, `FushiEmbeddedNovelReaderView`, 790 LOC) -> `NSH UI` + `Platform Adapter`。
  - `lib/src/fushi_novel_reader_panels.dart` (`FushiNovelOutlineEntry`, `FushiNovelBookmarkEntry`, `FushiNovelSettingsSheetContent`, 783 LOC) -> `NSH UI`（大纲/书签状态归 `venire_novel_core`）。
  - `lib/src/fushi_novel_reader_blocks.dart` (355 LOC) -> `Rust Core`（解析/排版块归 `venire_novel_core`）。
- `module_rossi`：
  - `lib/module_rossi.dart` (`RossiModule`, 701 LOC) -> `Platform Adapter`（壳装配）。
  - `lib/src/rossi_breeze_plugin_bridge.dart` (`RossiBreezePluginBridge`, 697 LOC) -> `Rust Core`（收敛至 `venire_plugin_host` + `rossi_rust`）。
  - `lib/src/rossi_qjs_plugin_host.dart` (`RossiQjsPluginHost`, 197 LOC, `FRB`) -> `Rust Core`（剥离 FRB，经 `venire_plugin_host` 暴露 `nshm`）。
  - `lib/src/skwir_file_view.dart` (204 LOC) -> `Platform Adapter`（对应 `venire-skwir-native`，非 AppKit 自动回退）。

---

## 3. `flutter/packages/` 全量盘点（35 包 / 494 `lib/` / 162,911 LOC）

| 包名 | Dart (all/lib/test) | `lib/` LOC | FRB | 主归属（含混合拆分） | 目标 Rust Core | NSH 对应实现 / 路径 | 关联卡 |
| --- | :---: | ---: | :---: | --- | --- | --- | --- |
| `venire_design_system` | 231 / 165 / 66 | 67,400 | - | `NSH UI`（通用 M3E/令牌） | 无（主题令牌单源 `nsh/theme.json`） | `nsh-m3 0.3.3` + `nsh/packages/venire-ui/src/components/{energy,expressive,icons,chrome}/` | — |
| `venire_media_player` | 58 / 43 / 15 | 14,864 | - | `Platform Adapter` + `NSH UI` + `Rust Core` | `venire_media_core` | `nsh/packages/venire-ui/src/components/media/` | `NSH-43` |
| `venire_workspace_bubbles` | 36 / 27 / 9 | 10,217 | `FRB` | `Rust Core` + `可删除重复实现` + `NSH UI` | `venire_bubbles_core` + `venire_state_core` | `nsh/workbench/ext/venire-bubbles-nshm` + `venire-ui/src/components/bubbles/` | `NSH-45` `NSH-44` |
| `venire_settings_kit` | 39 / 29 / 10 | 9,223 | - | `Rust Core` + `NSH UI` | `venire_state_core` + `freya_core` | `nsh/packages/venire-ui/src/components/settings/` | `NSH-51` |
| `venire_novel_reader` | 29 / 24 / 5 | 9,031 | `FRB` | `Rust Core` + `可删除重复实现` + `NSH UI` | `venire_novel_core` | `nsh/workbench/ext/venire-novel-nshm` + `nsh/packages/reader-kit/` | `NSH-46` `NSH-43` |
| `venire_telegram_ui` | 20 / 16 / 4 | 7,654 | - | `NSH UI` + `Rust Core`（只读盘点，禁改） | `venire_social_core` | `nsh/packages/venire-ui/src/components/telegram/`（禁改） | `NSH-49` |
| `venire_browser` | 20 / 15 / 5 | 4,557 | - | `Platform Adapter` + `Rust Core` + `NSH UI` | `venire_plugin_host` + `venire_source_core` | `nsh/workbench/ext/venire-skwir-native` / Otoban 宿主适配 | `NSH-50` |
| `venire_widget_grid` | 16 / 13 / 3 | 4,446 | - | `NSH UI` + `Rust Core` | `venire_state_core` | `nsh/packages/venire-ui/src/components/widget_board/` | `NSH-51` |
| `venire_shell_ui` | 23 / 16 / 7 | 4,322 | - | `Platform Adapter` + `NSH UI` + `Rust Core` | `venire_state_core` | `nsh/workbench/App.tsx` + `nsh/packages/venire-ui/src/components/{sidebar,chrome}/` | `NSH-44` |
| `venire_diagnostics` | 13 / 11 / 2 | 3,911 | - | `Rust Core` + `Platform Adapter` + `NSH UI` | `freya_core` | 待建日志/监控 `nshm` 适配 | `NSH-48` |
| `venire_bento_detail` | 17 / 11 / 6 | 3,132 | - | `NSH UI`（约束求解可下沉） | `venire_state_core`（布局参数可选） | `nsh/packages/venire-ui/src/components/detail/` | — |
| `venire_side_detail` | 15 / 10 / 5 | 2,771 | - | `NSH UI` | 无（纯布局与缩略条） | `nsh/packages/venire-ui/src/components/detail_real/` | — |
| `venire_gesture_commands` | 8 / 7 / 1 | 2,765 | - | `Rust Core` + `NSH UI` | `ptilo_rust`（手势识别） | `nsh/packages/venire-ui/src/components/gesture/` | `NSH-50` |
| `venire_notifications` | 10 / 9 / 1 | 2,507 | - | `Rust Core` + `Platform Adapter` + `NSH UI` | `venire_state_core` | 待建通知中心 TSX + 系统通知适配器 | `NSH-44` |
| `venire_search` | 6 / 5 / 1 | 2,038 | - | `NSH UI` + `Rust Core` | `venire_timeline_core` | `nsh/packages/venire-ui/src/components/search_workspace/` | `NSH-49` |
| `venire_quick_review` | 9 / 6 / 3 | 1,956 | - | `Rust Core` + `NSH UI` | `venire_state_core` + `ptilo_rust` | `nsh/packages/venire-ui/src/components/quick_review/` | `NSH-44` |
| `venire_source_contracts` | 9 / 6 / 3 | 1,828 | - | `Rust Core` + `可删除重复实现` | `venire_source_core` + `venire_plugin_host` | `nsh/workbench/ext/venire-ptilo-native` | `NSH-47` `NSH-48` `NSH-50` |
| `venire_window_chrome` | 17 / 15 / 1 | 1,657 | `FRB` | `Platform Adapter` | 独立窗口材质 `nshm`（剥离 FRB） | `nsh/packages/venire-ui/src/components/chrome/` | `NSH-43` |
| `venire_ui_parity` | 7 / 5 / 1 | 1,403 | - | `Platform Adapter`（测试/审计工具） | 无（NSH 侧已用 `compare_parity.py`） | `nsh/migration/tools/compare_parity.py` | — |
| `venire_swimlane` | 13 / 9 / 4 | 1,287 | - | `NSH UI` + `Rust Core`（只读盘点，禁改） | `venire_state_core` | 泳道组件（禁改） | `NSH-44` |
| `venire_widget_board` | 5 / 4 / 1 | 1,067 | - | `Rust Core` | `venire_state_core` | `nsh/packages/venire-ui/src/components/widget_board/` | `NSH-51` |
| `venire_shared_download` | 6 / 5 / 1 | 794 | - | `Rust Core` + `可删除重复实现` | `freya_download_core` + `freya_core` | `nsh/packages/venire-ui/src/components/downloads/` | `NSH-48` |
| `venire_shapes` | 5 / 4 / 1 | 583 | - | `NSH UI` | 无（超椭圆/形变令牌） | `nsh/packages/venire-ui/src/components/expressive/` | — |
| `venire_network_direct` | 4 / 3 / 1 | 579 | - | `Rust Core` + `Platform Adapter` | `venire_xqt_transport` / `ptilo_rust`（rhttp DoH/ECH） | Rust 传输层直连 | `NSH-48` |
| `venire_contracts` | 7 / 4 / 3 | 485 | - | `可删除重复实现`（纯 Dart 接口层） | `venire_state_core` + `venire_source_core` | NSH `nshm` 强类型生成声明 | `NSH-43` |
| `venire_media_ai` | 8 / 6 / 2 | 454 | - | `Rust Core` + `Platform Adapter` | `venire_model_runtime` | 待建 `nshm` 推理任务 facade | `NSH-48` |
| `venire_undo` | 5 / 4 / 1 | 341 | - | `Rust Core` | `venire_state_core` | Crux Undo/Redo 命令栈 | `NSH-51` |
| `venire_translation` | 6 / 5 / 1 | 292 | - | `Rust Core` + `Platform Adapter` | `venire_translation_core` | 系统翻译桥 + Rust 调度 | `NSH-48` |
| `venire_native_drag_drop` | 3 / 2 / 1 | 283 | - | `Platform Adapter` | 无（宿主拖拽事件） | NSH AppKit / GPUI 原生拖拽 | — |
| `patches` (`open_filex`) | 8 / 7 / 1 | 281 | - | `Platform Adapter` | 无（仅 Flutter 补丁） | NSH 宿主系统打开文件 API | — |
| `flutter_gpui_host` | 4 / 3 / 1 | 273 | - | `Platform Adapter`（Flutter 嵌入 GPUI 桥） | `venire-wulfperl-native`（反向宿主） | NSH 原生直接运行 `--target gpui` | — |
| `venire_request_scheduler` | 2 / 1 / 1 | 241 | - | `Rust Core` | `venire_state_core` / `ptilo_rust` | 请求合并/取消下沉 Rust 调度 | `NSH-48` |
| `venire_runtime` | 3 / 2 / 1 | 150 | - | `可删除重复实现`（Flutter 懒加载壳） | `venire_state_core` | `nsh/workbench/App.tsx` 路由装配 | `NSH-44` |
| `venire_secure_store` | 2 / 1 / 1 | 83 | - | `Platform Adapter` | `freya_core`（安全凭据接口） | Keychain / libsecret / DPAPI 宿主适配器 | `NSH-48` |
| `venire_assets` | 1 / 1 / 0 | 36 | - | `NSH UI` | 无（静态字体/图标/EhTag 字典） | `nsh/packages/venire-ui/` + `nsh-i18n` | — |

**`venire_design_system/lib/src` 二级结构明细**（共 161 文件 / 67,218 LOC）：
`ui/` (57, 25,526)、`navigation/` (25, 12,033)、`calm/` (19, 7,179)、`icons/` (10, 5,858)、`energy/` (18, 4,405)、`motion/` (7, 4,031)、`context_menu/` (3, 1,554)、`desktop/` (2, 1,271)、单文件主题/动效/桥接 20 个（含 `venire_prism_motion.dart` 699、`venire_more_menu.dart` 568、`venire_prism_motion_wrappers.dart` 539、`venire_prism_controls.dart` 485、`expressive_settings_list.dart` 356、`venire_floating_navigation.dart` 324、`expressive_shapes.dart` 308、`venire_navigation_kit.dart` 302、`venire_theme.dart` 261 等）。**结论**：通用 M3/M3E 严禁平行手搓，NSH 侧统一消费已锁定的 `nsh-m3 0.3.3` 与 `nsh/theme.json`；Flutter 侧原封保留供老版使用。

---

## 4. 前 10 个迁移收益最高、最先退役重复 Dart 逻辑的切入点（AC #2）

| 排名 | 切入点（文件 / 类） | Dart `lib/` LOC | 重复/迁移痛点 | 目标 Rust Core | 关联任务 |
| :---: | --- | ---: | --- | --- | :---: |
| 1 | `venire_workspace_bubbles` (`bubble_controller.dart`, `WorkspaceBubbleController` 等) | 10,217 | FRB 双端同步与气泡状态机重复；`venire_bubbles_core` 与 `venire-bubbles-nshm` 已就绪 | `venire_bubbles_core` + `venire_state_core` | `NSH-45` |
| 2 | `module_prisma` (`pawchive_source_adapter.dart`, `shim/app_settings.dart`, `creator_profile_page.dart`) | 13,787 | 外部站点采集/设置/缓存整套 Dart 运行时与 `ptilo_rust` 平行维护 | `ptilo_rust` + `venire_source_core` | `NSH-47` |
| 3 | `venire_novel_reader` (`novel_reader_view.dart`, `frb_generated.dart` 等) | 9,031 | 3 个文件超 990 行且强绑 FRB 生成码；`venire_novel_core` 与 `venire-novel-nshm` 已建 | `venire_novel_core` | `NSH-46` |
| 4 | `venire_settings_kit` (`venire_settings_bento_layout.dart`, `venire_settings_node_canvas.dart`) | 9,223 | 设置 Schema、搜索索引、活动统计与 Bento 分区逻辑滞留 Dart | `venire_state_core` + `freya_core` | `NSH-51` |
| 5 | `venire_source_contracts` (`source_models.dart`, `qjs_plugin_host.dart`, `breeze_plugin_bridge.dart`) | 1,828 | 跨站点契约与 QJS 插件桥同时在 Dart 与 Rust 定义，漂移风险高 | `venire_source_core` + `venire_plugin_host` | `NSH-47` `NSH-50` |
| 6 | `venire_shared_download` (`freya_shared_download_store.dart`, `shared_download_site_registry.dart`) | 794 | 跨应用下载索引与去重已存在 `freya_download_core` | `freya_download_core` + `freya_core` | `NSH-48` |
| 7 | `venire_gesture_commands` (`gesture_models.dart`, `gesture_command_store.dart`) | 2,765 | 单笔手势识别/匹配/存储逻辑应完全框架无关，TSX 只负责轨迹绘制 | `ptilo_rust` | `NSH-50` |
| 8 | `venire_widget_board` + `venire_widget_grid` (`board_layout.dart`, `grid_layout.dart`, `venire_widget_board.dart`) | 5,513 | 网格布局求解与编辑态状态机应收敛到单一 Rust Core | `venire_state_core` | `NSH-51` |
| 9 | `venire_quick_review` (`quick_review_models.dart`, `QuickReviewController`) | 1,956 | 快审队列/偏好/快照状态机重复，可由 Crux 统一驱动 | `venire_state_core` + `ptilo_rust` | `NSH-44` |
| 10 | `venire_undo` (`venire_undo.dart`, `VenireEditHistory`) + `venire_request_scheduler` | 582 | 体积小、耦合低、零平台依赖，最适合作为 `nshm` 极简迁移样板率先退役 | `venire_state_core` | `NSH-51` `NSH-48` |

---

## 5. 与 `NSH-43..NSH-51` 任务 ID 双向关联矩阵（AC #3）

| 任务 ID | 标题摘要 | 状态 | 覆盖的 `flutter/packages` & `flutter/modules` | 对应 Rust Core |
| --- | --- | --- | --- | --- |
| `NSH-43` | Rust Core 与绑定层解耦（剥离 FRB，拆分 Core / FRB / NSH 绑定） | To Do | `venire_novel_reader`, `venire_workspace_bubbles`, `venire_window_chrome`, `venire_contracts`, `module_rossi` (`rossi_qjs_plugin_host.dart`), `module_ptilo` | 全部 `core/*` |
| `NSH-44` | Crux `venire_state_core` 统一业务状态运行时接入 NSH | To Do | `venire_shell_ui`, `venire_notifications`, `venire_quick_review`, `venire_runtime`, `venire_workspace_bubbles`, `venire_swimlane` | `venire_state_core` |
| `NSH-45` | 工作区气泡后端化迁移 | To Do | `venire_workspace_bubbles` | `venire_bubbles_core` |
| `NSH-46` | 小说阅读器 Rust Core 接入 NSH | To Do | `venire_novel_reader`, `module_fushi`, `module_novel` | `venire_novel_core` |
| `NSH-47` | Prisma / 外部站点业务收敛至 Ptilo Rust | To Do | `module_prisma`, `venire_source_contracts` | `ptilo_rust`, `venire_source_core` |
| `NSH-48` | 下载、同步与 Freya 存储统一后端接入 NSH | To Do | `venire_shared_download`, `venire_diagnostics`, `venire_network_direct`, `venire_translation`, `venire_media_ai`, `venire_secure_store`, `venire_request_scheduler` | `freya_core`, `freya_download_core`, `venire_sync_core`, `venire_translation_core`, `venire_model_runtime` |
| `NSH-49` | 时间线、搜索与筛选统一走 Rust Core | To Do | `venire_search`, `venire_telegram_ui` (只读), `module_prisma`（列表筛选部分） | `venire_timeline_core`, `venire_social_core` |
| `NSH-50` | 手势识别与插件宿主边界整理 | To Do | `venire_gesture_commands`, `venire_browser`, `venire_source_contracts`, `module_rossi` (`rossi_breeze_plugin_bridge.dart`, `rossi_qjs_plugin_host.dart`) | `ptilo_rust`, `venire_plugin_host` |
| `NSH-51` | 通用设置 Schema、索引、撤销重做与小组件看板 Rust 化 | To Do | `venire_settings_kit`, `venire_undo`, `venire_widget_board`, `venire_widget_grid` | `venire_state_core`, `freya_core` |

---

## 6. 结构化 JSON 迁移蓝图（AC #1）

```json
{
  "schema_version": "1.0",
  "task_id": "NSH-52",
  "generated_at": "2026-12-30",
  "repo_head": "feb5df46",
  "branch": "feat/nsh-ui-migration",
  "totals": {
    "packages_dirs": 35,
    "modules_dirs": 5,
    "total_dirs": 40,
    "all_dart_files": 759,
    "lib_dart_files": 570,
    "lib_loc": 180898
  },
  "flutter_compat_strategy": "所有老版 Flutter 入口保持只读不删；共享 Rust Core 零 FRB/NSH 依赖，Flutter 经独立 *_frb 薄适配层复用，NSH 经 nshm 原生模块接入。",
  "entries": [
    {"path": "flutter/modules/module_prisma", "lib_dart": 61, "lib_loc": 13787, "owner": ["Rust Core", "可删除重复实现", "NSH UI"], "target_crates": ["ptilo_rust", "venire_source_core"], "tasks": ["NSH-47", "NSH-49"]},
    {"path": "flutter/modules/module_fushi", "lib_dart": 6, "lib_loc": 2330, "owner": ["NSH UI", "Rust Core"], "target_crates": ["venire_novel_core"], "tasks": ["NSH-46"]},
    {"path": "flutter/modules/module_rossi", "lib_dart": 5, "lib_loc": 1801, "owner": ["Platform Adapter", "Rust Core"], "target_crates": ["windcore", "venire_plugin_host"], "tasks": ["NSH-43", "NSH-50"]},
    {"path": "flutter/modules/module_novel", "lib_dart": 1, "lib_loc": 61, "owner": ["NSH UI"], "target_crates": ["venire_novel_core"], "tasks": ["NSH-46"]},
    {"path": "flutter/modules/module_ptilo", "lib_dart": 3, "lib_loc": 8, "owner": ["可删除重复实现"], "target_crates": ["ptilo_rust"], "tasks": ["NSH-43", "NSH-44"]},
    {"path": "flutter/packages/venire_design_system", "lib_dart": 165, "lib_loc": 67400, "owner": ["NSH UI"], "target_crates": [], "nsh_target": "nsh-m3@0.3.3 + nsh/theme.json", "tasks": []},
    {"path": "flutter/packages/venire_media_player", "lib_dart": 43, "lib_loc": 14864, "owner": ["Platform Adapter", "NSH UI", "Rust Core"], "target_crates": ["venire_media_core"], "tasks": ["NSH-43"]},
    {"path": "flutter/packages/venire_workspace_bubbles", "lib_dart": 27, "lib_loc": 10217, "owner": ["Rust Core", "可删除重复实现", "NSH UI"], "target_crates": ["venire_bubbles_core", "venire_state_core"], "tasks": ["NSH-45", "NSH-44"]},
    {"path": "flutter/packages/venire_settings_kit", "lib_dart": 29, "lib_loc": 9223, "owner": ["Rust Core", "NSH UI"], "target_crates": ["venire_state_core", "freya_core"], "tasks": ["NSH-51"]},
    {"path": "flutter/packages/venire_novel_reader", "lib_dart": 24, "lib_loc": 9031, "owner": ["Rust Core", "可删除重复实现", "NSH UI"], "target_crates": ["venire_novel_core"], "tasks": ["NSH-46", "NSH-43"]},
    {"path": "flutter/packages/venire_telegram_ui", "lib_dart": 16, "lib_loc": 7654, "owner": ["NSH UI", "Rust Core"], "target_crates": ["venire_social_core"], "tasks": ["NSH-49"]},
    {"path": "flutter/packages/venire_browser", "lib_dart": 15, "lib_loc": 4557, "owner": ["Platform Adapter", "Rust Core", "NSH UI"], "target_crates": ["venire_plugin_host", "venire_source_core"], "tasks": ["NSH-50"]},
    {"path": "flutter/packages/venire_widget_grid", "lib_dart": 13, "lib_loc": 4446, "owner": ["NSH UI", "Rust Core"], "target_crates": ["venire_state_core"], "tasks": ["NSH-51"]},
    {"path": "flutter/packages/venire_shell_ui", "lib_dart": 16, "lib_loc": 4322, "owner": ["Platform Adapter", "NSH UI", "Rust Core"], "target_crates": ["venire_state_core"], "tasks": ["NSH-44"]},
    {"path": "flutter/packages/venire_diagnostics", "lib_dart": 11, "lib_loc": 3911, "owner": ["Rust Core", "Platform Adapter", "NSH UI"], "target_crates": ["freya_core"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_bento_detail", "lib_dart": 11, "lib_loc": 3132, "owner": ["NSH UI"], "target_crates": ["venire_state_core"], "tasks": []},
    {"path": "flutter/packages/venire_side_detail", "lib_dart": 10, "lib_loc": 2771, "owner": ["NSH UI"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/venire_gesture_commands", "lib_dart": 7, "lib_loc": 2765, "owner": ["Rust Core", "NSH UI"], "target_crates": ["ptilo_rust"], "tasks": ["NSH-50"]},
    {"path": "flutter/packages/venire_notifications", "lib_dart": 9, "lib_loc": 2507, "owner": ["Rust Core", "Platform Adapter", "NSH UI"], "target_crates": ["venire_state_core"], "tasks": ["NSH-44"]},
    {"path": "flutter/packages/venire_search", "lib_dart": 5, "lib_loc": 2038, "owner": ["NSH UI", "Rust Core"], "target_crates": ["venire_timeline_core"], "tasks": ["NSH-49"]},
    {"path": "flutter/packages/venire_quick_review", "lib_dart": 6, "lib_loc": 1956, "owner": ["Rust Core", "NSH UI"], "target_crates": ["venire_state_core", "ptilo_rust"], "tasks": ["NSH-44"]},
    {"path": "flutter/packages/venire_source_contracts", "lib_dart": 6, "lib_loc": 1828, "owner": ["Rust Core", "可删除重复实现"], "target_crates": ["venire_source_core", "venire_plugin_host"], "tasks": ["NSH-47", "NSH-48", "NSH-50"]},
    {"path": "flutter/packages/venire_window_chrome", "lib_dart": 15, "lib_loc": 1657, "owner": ["Platform Adapter"], "target_crates": [], "tasks": ["NSH-43"]},
    {"path": "flutter/packages/venire_ui_parity", "lib_dart": 5, "lib_loc": 1403, "owner": ["Platform Adapter"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/venire_swimlane", "lib_dart": 9, "lib_loc": 1287, "owner": ["NSH UI", "Rust Core"], "target_crates": ["venire_state_core"], "tasks": ["NSH-44"]},
    {"path": "flutter/packages/venire_widget_board", "lib_dart": 4, "lib_loc": 1067, "owner": ["Rust Core"], "target_crates": ["venire_state_core"], "tasks": ["NSH-51"]},
    {"path": "flutter/packages/venire_shared_download", "lib_dart": 5, "lib_loc": 794, "owner": ["Rust Core", "可删除重复实现"], "target_crates": ["freya_download_core", "freya_core"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_shapes", "lib_dart": 4, "lib_loc": 583, "owner": ["NSH UI"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/venire_network_direct", "lib_dart": 3, "lib_loc": 579, "owner": ["Rust Core", "Platform Adapter"], "target_crates": ["venire_xqt_transport", "ptilo_rust"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_contracts", "lib_dart": 4, "lib_loc": 485, "owner": ["可删除重复实现"], "target_crates": ["venire_state_core", "venire_source_core"], "tasks": ["NSH-43"]},
    {"path": "flutter/packages/venire_media_ai", "lib_dart": 6, "lib_loc": 454, "owner": ["Rust Core", "Platform Adapter"], "target_crates": ["venire_model_runtime"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_undo", "lib_dart": 4, "lib_loc": 341, "owner": ["Rust Core"], "target_crates": ["venire_state_core"], "tasks": ["NSH-51"]},
    {"path": "flutter/packages/venire_translation", "lib_dart": 5, "lib_loc": 292, "owner": ["Rust Core", "Platform Adapter"], "target_crates": ["venire_translation_core"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_native_drag_drop", "lib_dart": 2, "lib_loc": 283, "owner": ["Platform Adapter"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/patches", "lib_dart": 7, "lib_loc": 281, "owner": ["Platform Adapter"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/flutter_gpui_host", "lib_dart": 3, "lib_loc": 273, "owner": ["Platform Adapter"], "target_crates": [], "tasks": []},
    {"path": "flutter/packages/venire_request_scheduler", "lib_dart": 1, "lib_loc": 241, "owner": ["Rust Core"], "target_crates": ["venire_state_core", "ptilo_rust"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_runtime", "lib_dart": 2, "lib_loc": 150, "owner": ["可删除重复实现"], "target_crates": ["venire_state_core"], "tasks": ["NSH-44"]},
    {"path": "flutter/packages/venire_secure_store", "lib_dart": 1, "lib_loc": 83, "owner": ["Platform Adapter"], "target_crates": ["freya_core"], "tasks": ["NSH-48"]},
    {"path": "flutter/packages/venire_assets", "lib_dart": 1, "lib_loc": 36, "owner": ["NSH UI"], "target_crates": [], "tasks": []}
  ]
}
```

---

## 7. 验证记录与剩余风险

| 命令 / 检查项 | 退出码 | 结果 |
| --- | :---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Zeron engine running (`pid 695`), `mode=synced`（IPC 未监听 `127.0.0.1:27654`） |
| Python 全量目录扫描 (`flutter/packages`, `flutter/modules`, `core/`) | `0` | 35 packages + 5 modules = 40 目录，570 `lib/` 文件 / 180,898 LOC；18 个 `core/` crate |
| `git log -1 --format="%ci %h %d %s"` | `0` | `2026-12-30 21:32:45 +0800 feb5df46 (HEAD -> feat/nsh-ui-migration)` |
| `ls -l /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh` | `0` | 二进制存在（87,965,952 bytes，Dec 26 15:42） |
| JSON 校验与条目核对 | 见下方回执 | 写入后已验证 JSON 可解析且恰好 40 条（35+5） |
| NSH 截图与 `compare_parity.py` 四联图 | 未运行 | **原因**：`NSH-52` 为纯只读盘点与蓝图文档任务，不涉及 TSX/UI 组件改动或像素对齐 |

**状态与剩余风险**：
- **不可标为 `VERIFIED`（UI 维度）**：本报告为只读代码盘点蓝图，未修改 `nsh/migration/ledger/`，也未执行 `nsh test` / 四联图截图对比。
- **剩余工作**：由 `coordinator` 审阅后决定是否将本文件独立提交，并在 `NSH-43..NSH-51` 任务卡中反向补充对本报告的链接引用。
- **超大文件告警**（盘点中发现超过 `AGENTS.md` 1000 行红线的既有 Dart 文件，供后续拆解参考）：`venire_diagnostics/lib/src/venire_diagnostics_center_view.dart` (1,152)、`venire_novel_reader/lib/src/novel_reader_view.dart` (1,085)、`venire_novel_reader/lib/src/novel_reader_panels.dart` (1,037)。
