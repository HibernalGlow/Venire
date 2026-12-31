---
id: NSH-111
title: 'Crux 插件与发现域：云端更新、字节码缓存、动态筛选 Schema 与追更订阅巡检'
status: Done
assignee: []
created_date: '2026-12-31T10:25:00Z'
labels:
  - nsh
  - rossi
  - crux
  - rust
  - plugins
  - p1
milestone: m-2
dependencies:
  - NSH-108
  - NSH-109
references:
  - vendor/rossi/lib/plugin/plugin_registry_service.dart
  - vendor/rossi/lib/plugin/plugin_cloud_update_service.dart
  - vendor/rossi/lib/plugin/plugin_install_service.dart
  - vendor/rossi/lib/plugin/plugin_bytecode_cache.dart
  - vendor/rossi/lib/plugin/utils/plugin_cloud_download_utils.dart
  - vendor/rossi/lib/page/plugin_settings/method/plugin_settings_web_login.dart
  - vendor/rossi/lib/page/discover/service/discover_router.dart
  - vendor/rossi/lib/page/discover/service/discover_tabs.dart
  - vendor/rossi/lib/page/comic_list/scene_filter/plugin_list_filter_schema.dart
  - vendor/rossi/lib/page/comic_follow/cubit/search_subscription_detection.dart
  - nsh/workbench/ext/venire-breeze-ffi/src/updates.rs
  - nsh/workbench/ext/venire-breeze-ffi/src/catalog.rs
priority: medium
ordinal: 111000
---

## Description

<!-- SECTION:DESCRIPTION:BEGIN -->
将 Rossi 插件生命周期管理、发现页动态路由与筛选 Schema 解析、网页登录编排以及追更/搜索订阅巡检统一下沉到 Rust Crux 域，消除 `venire-breeze-ffi` 旁路与 Dart 侧的行为分叉。

### 待下沉的 Dart 模块清单
1. **插件注册、云端更新与字节码缓存**（`plugin_registry_service.dart`、`plugin_cloud_update_service.dart`、`plugin_install_service.dart`、`plugin_bytecode_cache.dart`、`plugin_cloud_download_utils.dart`、`plugin_update_channel_utils.dart`、`plugin_version_utils.dart`）：版本/更新通道比对、云端清单校验、QJS 字节码缓存失效与重建。
2. **发现页路由与动态筛选 Schema**（`discover_router.dart`、`discover_tabs.dart`、`plugin_function_kind.dart`、`plugin_list_filter_schema.dart`）：解析插件声明的 Tab 结构、功能分类与动态筛选表单 Schema。
3. **追更与搜索订阅巡检引擎**（`search_subscription_detection.dart`、`comic_follow_sync.dart`）：将「已读基准 vs 最新探测」差集判定与巡检状态机收口到 Crux（替代 `updates.rs` 独立旁路）。
4. **插件网页登录编排**（`plugin_settings_web_login.dart`）：登录会话状态与 Cookie 校验回写留在 Rust，仅通过 `ShellBridgeOperation` 唤起平台 WebView 并接收回调。

### Crux 边界设计
- **Event**：`RossiPluginEvent`（检查更新、安装/卸载/排序、切换发现 Tab、更新动态筛选值、触发追更/订阅巡检、发起/完成网页登录）。
- **Model / ViewModel**：输出已过滤的插件列表（结合 `NSH-109` 受限源策略）、更新状态、已解析的动态筛选控件描述、追更未读计数与增量结果。
- **Effect**：网络拉取、QJS 执行、字节码缓存与 SQLite 写入走 `HostOperation`；WebView 登录窗走 `ShellBridgeOperation`。
- **NSH 绘制层**：按 Schema 投影渲染发现页与插件筛选表单，不解析插件原始 JSON 协议。
<!-- SECTION:DESCRIPTION:END -->

## Acceptance Criteria
<!-- AC:BEGIN -->
- [x] #1 插件版本比对（`compare_version`）、字节码缓存失效、动态筛选 Schema 与追更订阅差集判定（`resolve_search_subscription_check`/`read`）已在 `core/venire_state_core/src/domain/rossi_plugins.rs` 落地并通过单测。
- [x] #2 插件网页登录已接入 `ShellBridgeOperation::OpenPluginWebLogin` 与 `HostOperation::PersistRossiPluginCookies` 闭环。
- [x] #3 已通过 `VenireEvent::RossiPlugins` / `RossiPluginsView` 与 `StateFacade::rossi_query`（`compare_version`）统一收口至 Crux。
<!-- AC:END -->
