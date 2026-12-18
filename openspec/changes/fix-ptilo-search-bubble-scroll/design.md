# 搜索气泡的滚动现场

## Context
搜索结果页根据气泡可见性启停系统返回处理。共享返回容器在禁用时移除外层组件，会让内部列表失去原有滚动状态。

## Goals / Non-Goals
在气泡保活期间保持同一滚动视图。范围外（out of scope）包括查询、缓存、断点和动画样式。

## Decisions
对启用系统返回拦截的页面保持容器层次稳定，仅切换返回权限和回调。沿用 `venire.DESIGN` 的 `components.workspace_bubble`，按 `feature.ptilo.artist_page_navigation` 检查返回首帧，避免额外读盘或跳转。

## Risks / Trade-offs
其他组件拦截系统返回时，后台容器也可能收到通知。禁用时需忽略通知，并测试重新启用后只处理一次。
