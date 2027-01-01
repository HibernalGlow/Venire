# Handoff: 侧栏随机形状系统 1:1 复刻与 nsh-m3 0.4.3 `<Shape>` 接入完成

- **From**: `worker`
- **To**: `coordinator`
- **Date**: 2027-01-01
- **Status**: Implemented (pending `nsh test` run after `.describe.lock` clears)

## 1. 本次全部完成改动
1. **侧栏默认接入选中时随机换形（`VenireNavigationLayerBuilder` 1:1 语义）**
   - `nsh/packages/venire-ui/src/components/sidebar/VenireNavigationMark.tsx`：`VenireNavigationLayersSpec` 新增 `readonly randomOnSelect?: boolean`。
   - `nsh/workbench/src/freyaSharedStoreHelpers.ts`：`defaultPtiloTabLayers(id)` 默认开启 `{ randomOnSelect: true }`（用户 `~/.freya/` 显式配置的 `navigation.tabLayers` 仍优先）。
   - `nsh/workbench/src/freyaSharedStore.ts`：`resolveDesktopDestinations` 与 `resolveMobileDockTabs` 透传 `randomOnSelect: lyr.randomOnSelect`。
   - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebar.tsx`：接入 `drawnLayers` 抽签缓存——仅在 `selectedId` 实际切换时调用 `VenireNavigationLayers.shuffled(activeId)` 换形，切换工作区清空缓存，非激活项保留上次抽签轮廓；新增可选 `randomShapes?: () => boolean` 覆写入口。
2. **侧栏背景剪影迁至 `nsh-m3@0.4.3` 原生 `<Shape>`**
   - `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`：移除右侧 `<Canvas>` + `traceMaterialShapeUnitPath` 绘制，改为右锚定（`84×40`、`pointerEvents: "none"`、`overflow: "hidden"`）的原生 `<Shape>`（支持全部 35 个官方 M3E 形状与 `MotionToken::DefaultSpatial.spring()` 自动形变，并在 `reduce_motion()` 下自动抑制）。
3. **根作用域挂载 `<VenireShapeScope>`**
   - `nsh/workbench/App.tsx`：在 `<BubbleScope>` 外包裹 `<VenireShapeScope config={sharedStore.shapeConfig()}>`，全局激活 `PERIODIC` 定时轮换。
4. **`VenireShapedBox` 回退容器对齐超椭圆**
   - `nsh/packages/venire-ui/src/components/expressive/VenireShapedWidgets.tsx`：关闭形变回退 `<View>` 增加 `borderCurve: "continuous"`。

## 2. 仍保留的 `traceMaterialShapeUnitPath` 调用点
- `navigation_dock_parity_part2.tsx` 的 `traceMaterialShapeUnitPath` 仍被以下两处调用，未删改以免影响相交裁剪渲染：
  - `VenireNavigationMark.tsx`（`24×24` 双层图标 + 径向渐变相交裁剪）
  - `navigation_dock_parity_part3.tsx`（底部 Dock 高亮指示器）
- 后续待 `nsh-m3` 支持导出形状路径或原生遮罩/裁剪后，可一并替换。

## 3. 验证状态
- 之前运行 `nsh test nsh/workbench/SidebarShowcase.test.tsx` 时命中了其他进程的 `nsh/workbench/.nsh/rust/.describe.lock`，已终止避免阻塞；锁释放后请执行 `nsh test nsh/workbench/SidebarShowcase.test.tsx` 复核。
