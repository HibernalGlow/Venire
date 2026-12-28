---
id: 20261228-r48_nsh52-dart-rust-first-blueprint
from: worker-r48
to: coordinator
task: NSH-52
type: handoff
status: open
created: 2026-12-28 02:18
---

## 摘要

已完成 `NSH-52`（全量 Dart 业务代码盘点清单）的**只读盘点**：扫描 `flutter/packages/`（35 个目录，494 个 `lib/*.dart`、162,911 LOC；169 个 `test/*.dart`、39,707 LOC）与 `flutter/modules/`（5 个模块，76 个 `lib/*.dart`、17,987 LOC；18 个 `test/*.dart`、3,836 LOC），总计 **570 个业务源文件（180,898 LOC）** 与 **187 个测试文件（43,543 LOC）**。全流程未修改 `flutter/` 与 `vendor/`，未执行 `git commit`。

## 实测与验收证据

- **任务卡核对**：`backlog/tasks/nsh-52 - 全量-Dart-业务代码盘点清单-flutter-packages-与-modules-归属标注.md`（status: `To Do`，priority: `high`，dependencies: `[]`，labels: `rust-first`, `audit`, `blueprint`, `flutter-compat`, `p0`）。
- **本地运行器**：`/Users/glow/.local/zeron-cli/zeron status`（exit code `0`，Engine running pid `47117`，mode `synced`，IPC 未监听 `127.0.0.1:27654`）。
- **盘点脚本验证**：Python 只读扫描脚本（exit code `0`）精确统计全部包/模块 `lib` 与 `test` 行数、类定义、依赖标签（`F`/`IO`/`FFI`/`CH`/`FRB`/`N`）、`core/` Rust crates 及重复文件对照。
- **源码边界核查**：`git status --short -- flutter vendor`（exit code `0`）输出 `? vendor/ptilo`（既有的未跟踪子模块条目，本轮零改动 `flutter/` 与 `vendor/`）。
- **4-Panel Parity / Motion Filmstrip**：`N/A`（`NSH-52` 为纯只读架构盘点任务，不涉及 UI 页面改动或视觉像素验收；未伪造截图或标注 `VERIFIED`）。

## 现有 `core/` Rust Crates 基线

| Crate | `.rs` 文件 | LOC | 关键依赖特征 | 关联任务 |
| --- | ---: | ---: | --- | --- |
| `freya_core` | 9 | 3,271 | `rusqlite` | NSH-48, NSH-51 |
| `freya_download_core` | 9 | 2,647 | — | NSH-48 |
| `ptilo_rust` (`-> ../vendor/ptilo/rust`) | symlink | — | 外部子模块 | NSH-47, NSH-50 |
| `rossi_rust` (`-> ../vendor/rossi/rust`) | symlink | — | 外部子模块 | NSH-50 |
| `venire_bubbles_core` | 9 | 3,396 | `flutter_rust_bridge`（待剥离） | NSH-43, NSH-45 |
| `venire_cli_core` | 8 | 1,241 | `tokio` | — |
| `venire_model_runtime` | 4 | 750 | — | NSH-48 |
| `venire_novel_core` | 13 | 2,476 | `flutter_rust_bridge`（待剥离） | NSH-43, NSH-46 |
| `venire_plugin_host` | 6 | 2,418 | `tokio` | NSH-50 |
| `venire_social_core` | 8 | 2,359 | `tokio` | NSH-47, NSH-49 |
| `venire_source_core` | 9 | 2,180 | `tokio` | NSH-47, NSH-48 |
| `venire_state_core` | 11 | 2,426 | `crux`, `tokio` | NSH-44 |
| `venire_sync_core` | 3 | 525 | `tokio`, `reqwest` | NSH-48 |
| `venire_timeline_core` | 4 | 1,509 | — | NSH-49 |
| `venire_translation_core` | 6 | 1,290 | `tokio`, `reqwest` | NSH-48 |
| `venire_twikit_adapter` | 3 | 732 | — | NSH-47 |
| `venire_xqt_transport` | 16 | 3,905 | `tokio`, `reqwest` | NSH-47 |

## `flutter/packages/` 逐包归属蓝图（35 目录）

> 归属枚举：`Rust Core` / `NSH UI` / `Platform Adapter` / `可删除重复实现`（混合包标注主归属 + 拆分说明）。

| 包名 | `lib` 文件 / LOC | 主归属（含细分） | 目标现有 Rust Crate | 老版 Flutter 兼容策略 | 关联任务 |
| --- | ---: | --- | --- | --- | --- |
| `flutter_gpui_host` | 3 / 273 | `Platform Adapter` | `rossi_rust`（视图宿主） | 保留 MethodChannel `GpuiViewController`/`GpuiView`；NSH 使用原生视口嵌入 | NSH-50 |
| `patches` (`open_filex`) | 7 / 281 | `Platform Adapter` | — | 原样保留补丁包供 Flutter 使用；NSH 走宿主文件打开 API | — |
| `venire_assets` | 1 / 36 | `NSH UI` | — | 保留资源常量；NSH 映射至 `nsh/assets` 与 `theme.json` | — |
| `venire_bento_detail` | 11 / 3,132 | `NSH UI`（+ `Rust Core` 布局解算） | `venire_state_core` | `spatial_adaptive_engine.dart`(713)、`detail_responsive_layout.dart`(396) 几何求解可下沉 Rust；其余表面/弹幕/轮播留 UI；Flutter 保留原包 | NSH-44, NSH-51 |
| `venire_browser` | 15 / 4,557 | `Rust Core`（扩展加载/存储）+ `NSH UI` | `venire_plugin_host`, `freya_core` | `extension_models/storage/loader/beidewu_site_extension` 收敛至 `venire_plugin_host`；`extension_manager_page.dart`(747) 留 UI；Flutter 保留薄适配 | NSH-48, NSH-50 |
| `venire_contracts` | 4 / 485 | `Rust Core`（契约源） | `venire_state_core`, `venire_source_contracts`→`venire_source_core` | 作为跨端契约单一真源，改为 JSON/UniFFI schema 生成；Flutter 保留类型别名 | NSH-43, NSH-44 |
| `venire_design_system` | 165 / 67,400 | `NSH UI`（仅 1 文件 `IO`） | — | 164 文件纯 UI/动画/图标（`ui/` 25,526, `navigation/` 12,033, `calm/` 7,179, `icons/` 5,858, `energy/` 4,405, `motion/` 4,031）；仅 `venire_emoji_font.dart`(567) 属 `Platform Adapter`；NSH 统一收敛至 `nsh-m3@0.3.3` + `@venire/ui` | — |
| `venire_diagnostics` | 11 / 3,911 | `Rust Core`（日志/指标）+ `NSH UI` | `freya_core` / `venire_state_core` | `venire_log_hub.dart`(554)、`venire_log_persistence.dart`(231)、`venire_performance_metrics.dart`(257)、`venire_performance_monitor.dart`(478) 下沉 Rust；`center_view`(1,152) 与 `charts`(448) 留 UI | NSH-44, NSH-48 |
| `venire_gesture_commands` | 7 / 2,765 | `Rust Core`（识别/存储）+ `NSH UI` | `ptilo-rust`（`ptilo-gesture`） | `gesture_backend.dart`(275, FRB)、`gesture_models.dart`(644)、`gesture_command_store.dart`(307) 收敛至 `ptilo-rust`；Recorder/HUD/SettingsPane 留 UI；Flutter 经 FRB 兼容 | NSH-43, NSH-50 |
| `venire_media_ai` | 6 / 454 | `Rust Core`（模型管理/运行） | `venire_model_runtime` | `shaft_model_catalog/runner/store` 下沉 `venire_model_runtime`；`shaft_runtime.dart`(55, CH) 属 `Platform Adapter` | NSH-48 |
| `venire_media_player` | 43 / 14,864 | `Platform Adapter`（传输/解码）+ `NSH UI`（覆盖层） | `rossi_rust` / `freya_core` | `mpv_video_transport.dart`(919)、`fushi_host_transport.dart`(571)、`webview_video_session.dart`(590)、`video_frame_preview/poster/waveform` 走原生/Rust；`video_progress_store.dart`(316) 进 `freya_core`；`view/*` 留 UI | NSH-48 |
| `venire_native_drag_drop` | 2 / 283 | `Platform Adapter` | — | Flutter 保留拖拽插件；NSH 使用宿主原生 drag-drop 事件 | — |
| `venire_network_direct` | 3 / 579 | `Rust Core` | `venire_xqt_transport` / `venire_source_core` | `direct_transport_policy.dart`(255)、`pixez_direct_adapter.dart`(324) 与 Rust 传输层重复，收敛后 Flutter 改调绑定 | NSH-47, NSH-48 |
| `venire_notifications` | 9 / 2,507 | `NSH UI`（Toast/中心）+ `Platform Adapter`（系统通知） | `venire_state_core` | `system_notifier.dart`(372, IO) 属 `Platform Adapter`；通知队列/主题状态可进 `venire_state_core`；Toast/Center 留 UI | NSH-44 |
| `venire_novel_reader` | 24 / 9,031 | `Rust Core`（解析/分页/FRB）+ `NSH UI` | `venire_novel_core` | **剥离 `venire_novel_core` 的 FRB 依赖**；保留 `frb_*.dart`(1,067 LOC) 于独立绑定层供 Flutter 使用；`novel_reader_view`(1,085)/`panels`(1,037)/`overlays`(994) 留 UI 并按 1000 行阈值拆分；`system_bars`(120, CH) 属 `Platform Adapter` | NSH-43, NSH-46 |
| `venire_quick_review` | 6 / 1,956 | `Rust Core`（状态/撤销）+ `NSH UI` | `venire_state_core` | `quick_review_models.dart`(890)、`quick_review_undo_entry.dart`(51)、`stack_review_geometry.dart`(346) 收敛至 Rust；bar/panel 留 UI | NSH-44, NSH-51 |
| `venire_request_scheduler` | 1 / 241 | `可删除重复实现` | `venire_xqt_transport` / `venire_source_core` | Rust 侧已有 tokio 调度与 HTTP/2 限流；保留 Dart 薄包装仅兼容老 Flutter | NSH-47, NSH-48 |
| `venire_runtime` | 2 / 150 | `Rust Core`（模块注册） | `venire_state_core` | `module_registry.dart`(150) 可下沉统一启动状态；Flutter 保留轻量注册表 | NSH-44 |
| `venire_search` | 5 / 2,038 | `Rust Core`（查询/状态）+ `NSH UI` | `venire_timeline_core` | `scaffold_actions.dart`(264) 与搜索过滤/历史逻辑收敛至 `venire_timeline_core`；`scaffold.dart`(914) 留 UI | NSH-49 |
| `venire_secure_store` | 1 / 83 | `Platform Adapter` | `freya_core`（索引接口） | Keychain/Keystore 保持平台实现；NSH 走宿主 secure storage API | NSH-48 |
| `venire_settings_kit` | 29 / 9,223 | `NSH UI`（视图）+ `Rust Core`（Schema/索引/同步） | `freya_core`, `venire_sync_core`, `venire_state_core` | `venire_settings_search.dart`(409)、`venire_setting_entry.dart`(218)、`venire_sync_login.dart`(180) 收敛至 Rust；`freya_platform_storage_bridge.dart`(193, CH/IO) 属 `Platform Adapter`；其余 Bento/Canvas/LivePreview 留 UI | NSH-48, NSH-51 |
| `venire_shapes` | 4 / 583 | `NSH UI` | — | 形状配置与 token 同步至 `nsh/theme.json` 与 `@venire/ui` | — |
| `venire_shared_download` | 5 / 794 | `Rust Core` / `可删除重复实现` | `freya_download_core` | `freya_shared_download_store.dart`(438, IO)、`shared_download_site_registry.dart`(197) 与 `freya_download_core`(2,647 LOC) 功能重叠；Flutter 改薄封装 | NSH-48 |
| `venire_shell_ui` | 16 / 4,322 | `NSH UI` + `Platform Adapter` | `venire_state_core` | `venire_window_service.dart`(258, CH)、`venire_desktop_menu/multi_window`、`venire_macos_semantics` 属 `Platform Adapter`；`venire_shell_controller.dart`(244) 映射 `venire_state_core`；`venire_host_shell.dart`(991) 留 UI | NSH-44 |
| `venire_side_detail` | 10 / 2,771 | `NSH UI` | `venire_state_core` | 仅 `venire_image_load_settings.dart`(166) 状态进 Rust；`shell`(899)/`media_view`(459)/`thumbnail_strip`(392) 留 UI | NSH-44, NSH-53 |
| `venire_source_contracts` | 6 / 1,828 | `Rust Core` | `venire_source_core`, `venire_plugin_host` | `source_models.dart`(555)、`qjs_plugin_host.dart`(525)、`breeze_plugin_bridge.dart`(318) 迁移/统一至 Rust 契约；Flutter 保留适配接口 | NSH-47, NSH-50 |
| `venire_swimlane` | 9 / 1,287 | `NSH UI`（局部布局逻辑） | `venire_timeline_core` | `dwell/lane_focus/reveal_zones/strip_metrics` 纯计算，可保留在 TS 或可选移入 Rust | NSH-49 |
| `venire_telegram_ui` | 16 / 7,654 | `NSH UI` + `Rust Core`（客户端） | `venire_social_core` | `telegram_ui_client.dart`(54, FRB) 与 `telegram_link_utils.dart`(215) 走 `venire_social_core`；其余 12 个 `ui/*.dart` 留 UI（已推进 NSH-28） | NSH-43, NSH-47 |
| `venire_translation` | 5 / 292 | `Rust Core` + `Platform Adapter` | `venire_translation_core` | `rust_text_translator.dart`(76) 对接 `venire_translation_core`；`android_mlkit_translator.dart`(78, CH)、`apple_system_translator.dart`(85, CH) 属 `Platform Adapter` | NSH-48 |
| `venire_ui_parity` | 5 / 1,403 | `Platform Adapter`（测试工具） | — | 仅服务 Flutter 截图/健康审计，不进入 NSH 生产包 | — |
| `venire_undo` | 4 / 341 | `Rust Core`（历史栈） | `venire_state_core` | 撤销/重做栈收敛至 `venire_state_core`（`i18n/` 保留）；Flutter 改薄封装 | NSH-51 |
| `venire_widget_board` | 4 / 1,067 | `Rust Core`（布局契约） | `venire_state_core` | `board_layout.dart`(325)、`grid_layout.dart`(300)、`widget_contract.dart`(442) 无 Flutter 依赖，可直接 Rust 化 | NSH-51 |
| `venire_widget_grid` | 13 / 4,446 | `NSH UI` | `venire_state_core` | `venire_widget_board.dart`(976)、`inspector`(685)、`super_grid`(606) 留 NSH UI；状态读写走 `venire_widget_board` 的 Rust 契约 | NSH-51 |
| `venire_window_chrome` | 15 / 1,657 | `Platform Adapter` | — | `frb_*.dart`(736 LOC) 仅桥接原生窗口材质；Flutter 保留原实现，NSH 走宿主窗口 API | NSH-43 |
| `venire_workspace_bubbles` | 27 / 10,217 | `Rust Core` + `可删除重复实现` + `NSH UI` | `venire_bubbles_core` | **剥离 `venire_bubbles_core` 的 FRB 依赖**；`bubble_controller_fallback.dart`(529) 为重复实现（可删除/冻结）；`bubble_controller.dart`(948) 收敛为 Rust 驱动薄层；`island_segments`(263)、`retention_policy`(197) 进 Rust；其余 UI 组件留 NSH | NSH-43, NSH-45 |

## `flutter/modules/` 逐模块归属蓝图（5 模块）

| 模块名 | `lib` 文件 / LOC | 主归属（含细分） | 目标现有 Rust Crate | 老版 Flutter 兼容策略 | 关联任务 |
| --- | ---: | --- | --- | --- | --- |
| `module_fushi` | 6 / 2,330 | `NSH UI` + `Rust Core`（偏好/块解析） | `venire_novel_core`, `freya_core` | `fushi_novel_reader_blocks.dart`(355) 归 `venire_novel_core`；`preferences.dart`(123) 归 `freya_core`；其余 `panels/settings/view` 留 UI | NSH-46, NSH-48 |
| `module_novel` | 1 / 61 | `NSH UI`（装配入口） | `venire_novel_core` | 薄入口，保持不动以兼容老 Flutter | NSH-46 |
| `module_prisma` | 61 / 13,787 | `Rust Core` + `可删除重复实现` + `NSH UI` | `ptilo_rust`, `venire_source_core`, `venire_sync_core` | 最大退役收益模块！其中 `prisma_port/shim/*`(27 文件) + `pawchive_*`(服务/缓存/映射/适配, 2,573 LOC) + `prisma_site_catalog/query_dialect/http_transport/cloud_link_extractor` 全部收敛至 `ptilo_rust`/`venire_source_core`；**`prisma_cloud_link_extractor.dart`(361) 与 `prisma_port/shim/cloud_link_extractor.dart`(370) 直接重复**；`creator_ui/*`(9 文件) 与 `prisma_workspace_view.dart`(608) 留 NSH UI；老 Flutter 经 `ptilo_rust` 绑定访问 | NSH-47, NSH-48, NSH-49 |
| `module_ptilo` | 3 / 8 | `NSH UI`（占位入口） | `ptilo_rust` | 仅 8 LOC 转发入口，保持兼容即可 | — |
| `module_rossi` | 5 / 1,801 | `Platform Adapter` + `Rust Core`（插件桥） | `rossi_rust`, `venire_plugin_host` | `rossi_breeze_plugin_bridge.dart`(697)、`rossi_qjs_plugin_host.dart`(197, FRB) 收敛至 `venire_plugin_host`；`skwir_file_view.dart`(204) 属 `Platform Adapter`；`module_rossi.dart`(701) 保留 Flutter 装配 | NSH-43, NSH-50 |

## 前 10 个最高收益切入点（按代码退役量与跨端复用排序）

1. **`core/venire_bubbles_core` + `core/venire_novel_core` 剥离 FRB 依赖（NSH-43）**：当前 `core/` 下仅此 2 个 crate 仍硬绑 `flutter_rust_bridge`；拆分为纯 Core + 独立 FRB/NSH 绑定层后，可直接解锁 NSH 同进程调用并保留 `frb_*.dart`（2,515 LOC）供老 Flutter 零破坏使用。
2. **`module_prisma/lib/src/prisma_cloud_link_extractor.dart` vs `prisma_port/shim/cloud_link_extractor.dart` 重复实现去重（NSH-47）**：同一模块内存在 361 LOC 与 370 LOC 两套云盘链接提取器，收敛为 `ptilo_rust` / `venire_source_core` 单一实现立竿见影。
3. **`venire_workspace_bubbles/lib/src/bubble_controller_fallback.dart`（529 LOC）+ `bubble_controller.dart`（948 LOC）（NSH-45）**：与 `venire_bubbles_core`（3,396 LOC）并存双套气泡状态机，退役纯 Dart fallback 可消除同步漂移。
4. **`module_prisma/lib/src/prisma_port/shim/*` + `pawchive_*` 运行时（~5,500+ LOC，NSH-47）**：最大单一业务包袱，涵盖 HTTP 传输、站点目录、查询方言、账号同步与磁盘缓存；收敛至 `ptilo_rust` + `venire_source_core` + `venire_sync_core` 后 Dart 层仅保留 UI 与薄调用。
5. **`venire_shared_download`（794 LOC，NSH-48）**：`freya_shared_download_store.dart`(438) 与 `freya_download_core`（2,647 LOC）功能重复，统一走 Rust 下载内核。
6. **`venire_novel_reader` 分页/解析与 FRB 边界（NSH-46）**：`novel_reader_view`(1,085)/`panels`(1,037)/`overlays`(994) 过长且与 `venire_novel_core` 耦合 FRB；下沉状态后 NSH 侧可大幅简化并满足 `<=1000` 行规则。
7. **`venire_source_contracts` + `module_rossi/rossi_breeze_plugin_bridge.dart`（~2,722 LOC，NSH-50）**：QJS 与 Breeze 插件桥接散落多处，收敛至 `venire_plugin_host`（2,418 LOC）可统一权限隔离。
8. **`venire_widget_board`（1,067 LOC）+ `venire_undo`（341 LOC）+ `venire_settings_search`（409 LOC）（NSH-51）**：均为纯 Dart 数据结构/算法，零 Flutter 渲染依赖，迁入 `venire_state_core` / `freya_core` 成本最低、收益最稳。
9. **`venire_network_direct`（579 LOC）+ `venire_request_scheduler`（241 LOC）（NSH-47 / NSH-48）**：与 `venire_xqt_transport`（3,905 LOC）重叠，统一网络调度与直连策略避免双套限流。
10. **`venire_diagnostics`（日志/指标 ~1,520 LOC，NSH-44 / NSH-48）**：`venire_log_hub`、`venire_log_persistence`、`venire_performance_monitor` 收敛至 Rust 统一采集，避免 NSH/Flutter 双份诊断管线。

## 与 `NSH-43..NSH-51` 双向关联矩阵

| 任务 ID | 任务主题 | 对应的本蓝图模块/包 |
| --- | --- | --- |
| `NSH-43` | Rust Core 与绑定层解耦（剥离 FRB） | `venire_bubbles_core`, `venire_novel_core`, `venire_workspace_bubbles`, `venire_novel_reader`, `venire_gesture_commands`, `venire_telegram_ui`, `venire_window_chrome`, `module_rossi` |
| `NSH-44` | Crux `venire_state_core` 接入 NSH | `venire_contracts`, `venire_runtime`, `venire_shell_ui`, `venire_side_detail`, `venire_notifications`, `venire_bento_detail`, `venire_quick_review`, `venire_diagnostics` |
| `NSH-45` | 工作区气泡后端化迁移 | `venire_workspace_bubbles` (`bubble_controller.dart`, `bubble_controller_fallback.dart`, `workspace_retention_policy.dart`) |
| `NSH-46` | 小说阅读器 Rust Core 接入 | `venire_novel_reader`, `module_fushi`, `module_novel` |
| `NSH-47` | Prisma / 外部站点收敛至 Ptilo Rust | `module_prisma`, `venire_source_contracts`, `venire_network_direct`, `venire_request_scheduler`, `venire_telegram_ui` |
| `NSH-48` | 下载/同步/Freya 存储/翻译/模型统一接入 | `venire_shared_download`, `venire_media_ai`, `venire_translation`, `venire_secure_store`, `venire_browser`, `venire_media_player/video_progress_store`, `venire_settings_kit` |
| `NSH-49` | 时间线/搜索/筛选统一走 Rust Core | `venire_search`, `venire_swimlane`, `module_prisma` (`prisma_query_dialect.dart`) |
| `NSH-50` | 手势识别与插件宿主边界整理 | `venire_gesture_commands`, `venire_browser` (extension_host), `venire_source_contracts`, `module_rossi`, `flutter_gpui_host` |
| `NSH-51` | 设置 Schema/索引/撤销重做/小组件看板 Rust 化 | `venire_settings_kit`, `venire_undo`, `venire_widget_board`, `venire_widget_grid`, `venire_quick_review`, `venire_bento_detail` |

## 独立 JSON 汇总

```json
{
  "task": "NSH-52",
  "round": "R48",
  "readOnly": true,
  "flutterModified": false,
  "vendorModified": false,
  "gitCommitted": false,
  "generatedAt": "2026-12-28T02:18:00-08:00",
  "totals": {
    "packageDirs": 35,
    "packageLibFiles": 494,
    "packageLibLoc": 162911,
    "packageTestFiles": 169,
    "packageTestLoc": 39707,
    "moduleDirs": 5,
    "moduleLibFiles": 76,
    "moduleLibLoc": 17987,
    "moduleTestFiles": 18,
    "moduleTestLoc": 3836,
    "totalLibFiles": 570,
    "totalLibLoc": 180898,
    "totalTestFiles": 187,
    "totalTestLoc": 43543,
    "frbGeneratedFiles": 12,
    "frbGeneratedLoc": 2515,
    "designSystemIoFiles": 1
  },
  "coreCratesWithFrb": [
    "venire_bubbles_core",
    "venire_novel_core"
  ],
  "duplicateHotspots": [
    {
      "files": [
        "flutter/modules/module_prisma/lib/src/prisma_cloud_link_extractor.dart",
        "flutter/modules/module_prisma/lib/src/prisma_port/shim/cloud_link_extractor.dart"
      ],
      "loc": [361, 370],
      "targetCrate": "venire_source_core",
      "relatedTask": "NSH-47"
    },
    {
      "files": [
        "flutter/packages/venire_workspace_bubbles/lib/src/bubble_controller_fallback.dart"
      ],
      "loc": [529],
      "targetCrate": "venire_bubbles_core",
      "relatedTask": "NSH-45"
    },
    {
      "files": [
        "flutter/packages/venire_shared_download/lib/src/freya_shared_download_store.dart"
      ],
      "loc": [438],
      "targetCrate": "freya_download_core",
      "relatedTask": "NSH-48"
    }
  ],
  "top10EntryPoints": [
    { "rank": 1, "id": "NSH-43", "target": "core/venire_bubbles_core + core/venire_novel_core", "category": "Rust Core", "action": "strip FRB dependency into standalone binding crate" },
    { "rank": 2, "id": "NSH-47", "target": "module_prisma/*cloud_link_extractor.dart", "category": "可删除重复实现", "action": "dedupe two extractors into Rust" },
    { "rank": 3, "id": "NSH-45", "target": "venire_workspace_bubbles/bubble_controller_fallback.dart", "category": "可删除重复实现", "action": "retire pure Dart fallback in favor of venire_bubbles_core" },
    { "rank": 4, "id": "NSH-47", "target": "module_prisma/prisma_port/shim/* + pawchive_*", "category": "Rust Core", "action": "converge runtime into ptilo_rust + venire_source_core + venire_sync_core" },
    { "rank": 5, "id": "NSH-48", "target": "venire_shared_download", "category": "可删除重复实现", "action": "converge onto freya_download_core" },
    { "rank": 6, "id": "NSH-46", "target": "venire_novel_reader", "category": "Rust Core", "action": "bind NSH directly to venire_novel_core and split >1000 LOC views" },
    { "rank": 7, "id": "NSH-50", "target": "venire_source_contracts + module_rossi/rossi_breeze_plugin_bridge.dart", "category": "Rust Core", "action": "unify plugin host in venire_plugin_host" },
    { "rank": 8, "id": "NSH-51", "target": "venire_widget_board + venire_undo + venire_settings_search", "category": "Rust Core", "action": "move pure Dart state/layout/index logic to venire_state_core/freya_core" },
    { "rank": 9, "id": "NSH-47/NSH-48", "target": "venire_network_direct + venire_request_scheduler", "category": "可删除重复实现", "action": "consolidate into venire_xqt_transport" },
    { "rank": 10, "id": "NSH-44/NSH-48", "target": "venire_diagnostics", "category": "Rust Core", "action": "move log hub, persistence and perf metrics into Rust" }
  ],
  "relatedTasks": ["NSH-43", "NSH-44", "NSH-45", "NSH-46", "NSH-47", "NSH-48", "NSH-49", "NSH-50", "NSH-51"]
}
```

## 涉及改动文件

- `nsh/migration/handoffs/20261228-r48_nsh52-dart-rust-first-blueprint.md`（新建只追加交接报告）

## 需要对方处理的事项 / 共享文件变更单

- [ ] `coordinator` 审阅本蓝图并决定是否更新 `backlog/tasks/nsh-52*.md` 状态及在 `NSH-43..NSH-51` 任务卡中补写双向引用（本轮按要求未执行 `git commit`）。
- [ ] 后续拆分实施时优先推进前 3 项：`NSH-43`（剥离 FRB）、`NSH-47`（`cloud_link_extractor` 去重）、`NSH-45`（`bubble_controller_fallback.dart` 退役）。
