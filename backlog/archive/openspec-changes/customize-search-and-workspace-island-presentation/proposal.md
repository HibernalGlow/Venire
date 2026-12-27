# Proposal

## Why

打开气泡时额外出现的窗口边框和标题行挤占页面，多个气泡仅靠圆点也难以定位。用户需要从小白条直接跳转到目标气泡。搜索页还需要更容易找到的筛选入口。

## What Changes

- 变更分类：FEATURE、BEHAVIOR、VISUAL、INTEGRATION。
- 默认打开与切换气泡使用全屏内容，手机在安全区顶缘叠加细条，不占布局高度。用户仍可主动切换悬浮窗或选择完整气泡。
- 小白条每个气泡一段，按工作区标识稳定配色，点其他段立即切换，点击当前段管理。切换不弹标题胶囊。
- 搜索类型切换入口在窄屏使用紧凑图标呈现。
- 搜索筛选操作加入顶部自定义功能区，默认显示并可由用户排序或移入更多菜单。

## Modified Capabilities

- `navigation`：全屏打开、分段切换和工作区气泡条展示偏好。
- `ptilo-search-actions`：新增常用搜索动作的顶部定制契约。

## Impact

文件、函数与补丁清单见 [接入设计](design.md)。

- `core/venire_bubbles_core/src/`
- `flutter/packages/venire_workspace_bubbles/lib/src/workspace_island_segments.dart`
- `flutter/packages/venire_workspace_bubbles/lib/src/workspace_dynamic_island.dart`
- `flutter/packages/venire_workspace_bubbles/lib/src/workspace_floating_stage.dart`
- `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_sites.dart`
- `vendor/ptilo/flutter/lib/workspace/ptilo_workspace_surfaces.dart`
- `vendor/ptilo/flutter/lib/features/search/`
- `vendor/ptilo/flutter/lib/features/settings/`
