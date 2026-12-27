# 气泡内图片详情的系统返回逐级回退

## Why
在气泡内打开搜索并进入图片详情后，手机系统返回被背景搜索页抢走：返回一次直接回到搜索看板（搜索框页面），而不是先关闭详情回到搜索结果。详情自带的返回按钮走 `popOneLevel`，行为正常。根因是背景搜索页与详情同处一个 `ModalRoute`，背景的 `VenirePredictiveBackContainer`/`PopScope` 仍处于启用状态，先消费了返回事件。

## What Changes
- 变更分类：BUGFIX。
- 新增 `PtiloCoveredSurfaceBackScope`：气泡内存在局部详情时，把背景表面标记为「被覆盖」。
- 气泡宿主 `_withLocalDetail` 在局部详情活跃时用该 scope 包裹背景；搜索、库、设置三处背景返回拦截器读取该 scope 并在被覆盖时停用。
- 返回键恢复既有优先级：先逐级弹出局部详情，再退回搜索/库/设置面板自身层级；预测性返回手势与返回按钮同样生效。
- 详情内部的评论子页不受影响（scope 只包裹背景，不包裹详情）。

## Capabilities
### New Capabilities
无。

### Modified Capabilities
- `ptilo-artist-workspace`：新增「气泡局部详情系统返回」契约。

受影响 ID：`openspec/ids.yaml` 无该行为既有条目；以新增 Requirement 标题作为稳定 ID 锚点。

## Impact
- `vendor/ptilo/flutter/lib/shell/ptilo_structural_back_policy.dart`
- `vendor/ptilo/flutter/lib/features/detail/ptilo_bubble_workspace_host.dart`
- `vendor/ptilo/flutter/lib/features/detail/ptilo_detail_and_workspace_views.dart`
- `vendor/ptilo/flutter/lib/features/search/ptilo_search_view.dart`
- `vendor/ptilo/flutter/lib/features/library/ptilo_library_and_following_views.dart`
- `vendor/ptilo/flutter/lib/features/settings/ptilo_settings_view.dart`
- `vendor/ptilo/flutter/test/core-behavior/ptilo_surface_retention_test.dart`
