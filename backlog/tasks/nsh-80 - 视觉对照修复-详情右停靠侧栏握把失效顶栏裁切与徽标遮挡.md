---
id: NSH-80
title: '[视觉对照修复] 详情右停靠侧栏：握把拖拽/收起失效（「点不动」）、顶栏裁切与浮动徽标遮挡'
status: To Do
assignee: []
created_date: '2026-12-29T15:05:00Z'
labels:
  - ui-parity
  - detail-sidebar
  - bugfix
  - interaction
priority: high
ordinal: 80000
dependencies: []
references:
  - nsh/migration/screenshots/flutter_latest/ptilo/desktop/detail-dockedRight.png
  - nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx
  - nsh/workbench/src/DesktopDetailSidebarHost.tsx
  - nsh/workbench/App.tsx
---

## Description

用户实机截图（右停靠作品详情侧栏）同时暴露出 3 个直观缺陷：
1. 左侧竖条拖拽握把 `|` **完全「点不动」**（既不能拖拽调宽，点击也不能正常收起）。
2. 顶部停靠控制栏内容在右侧被**裁切溢出**（`模块排序` 被截成 `模`，`关闭` 按钮完全消失在屏幕外）。
3. 画师卡片左下角出现一个多余的青色锯齿形心形/收藏徽标，直接**遮挡了 Mika Pikazo 头像**。

## Root Cause (源码定位)

1. **拖拽握把「点不动」双重 Bug**：
   - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx:249-297`：`PtiloSidebarResizeHandle` **只有 `onPress={handleRelease}`，没有任何 `onTouchStart` / `onTouchMove` / `onTouchEnd`（或指针/鼠标拖拽）事件监听**。因此 `dragging()` 永远是 `false`，`props.onResizeDelta` 从未被调用。
   - `nsh/workbench/src/DesktopDetailSidebarHost.tsx:167-177`：即使 `props.expanded()` 被 `onToggleExpanded` 翻转为 `false`，`metrics()` 仍仅把 `sidebarWidth` 改为 `320` 而**继续渲染完整 `renderPanelContent()` 面板**，并未真正收起为窄轨/占位/边缘展开胶囊，导致用户点击握把完全感知不到收起效果。
   - 另：`nsh/workbench/App.tsx:287-304` 调用 `DesktopDetailSidebarHost` 时也未持久化/监听 `onChangeSidebarWidth`。
2. **顶栏控制按钮裁切溢出**：
   - `nsh/workbench/src/DesktopDetailSidebarHost.tsx:255-286`：单行非换行 `flex-row` 硬塞了 `<PtiloSidebarModeSwitcher compact={true} />`（5 项：`左停靠`、`右停靠`、`居中`、`悬浮`、`收起侧栏`）+ `模块排序` + `关闭` 共 7 个带文字控件到仅占视口 `34%` 宽度的右停靠面板内，且外层 `overflow-hidden`，导致右侧 `模块排序` 截断、`关闭` 被裁出视野。
3. **画师卡片左下角锯齿心形徽标遮挡头像**：
   - 需在 `PtiloImageDetailPage` 相关子组件中定位并核查为何浮动徽标落在画师头像左下角位置（原版 `detail-dockedRight.png` 中无此遮挡重叠）。

## Acceptance Criteria

- [x] `PtiloSidebarResizeHandle` 补齐水平拖拽手势（`onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel` + 桌面指针拖拽兼容），拖动超过阈值时实时调用 `onResizeDelta` 调宽且不触发误收起，轻点时正常触发 `onCollapse`。
- [x] `DesktopDetailSidebarHost` 在 `expanded() === false`（docked 模式）时真正收起为边缘展开胶囊或精简占位，而非继续以 `320px` 渲染整张详情页。
- [x] 改造 `DesktopDetailSidebarHost.tsx` 顶栏布局：在 `34%` 窄停靠宽下将形态切换收敛为紧凑图标分段条并保留 `flex-wrap`，确保 `模块排序`/`关闭` 等所有操作按钮完整可见、无裁切。
- [x] 定位并修复画师卡片左下角遮挡 Mika Pikazo 头像的浮动锯齿徽标（移动端 `VenireControlDial` `softBurst` 心形转盘在桌面停靠侧栏由 `showMobileControlDial={false}` 抑制）。
- [ ] 补充交互/布局测试并确认 `cd nsh/workbench && nsh check --offline` 通过（exit 0）。（纯 TS 单测已补充，受 `/Volumes/BOX` 满盘告警限制，待宿主清盘后复跑 `nsh check --offline` 与 `nsh test`）
