# 20261230-r103_neon-nsh80-sidebar-close — NSH-80 详情右停靠侧栏闭环修复

- **Task**: `NSH-80`（`backlog/tasks/nsh-80 - 视觉对照修复-详情右停靠侧栏握把失效顶栏裁切与徽标遮挡.md`）
- **Batch**: `V29-R103-NEON-NSH80-SIDEBAR-CLOSE`
- **Status**: 源码与纯 TS 单测已完成；受宿主机 `/Volumes/BOX` 磁盘余量告警限制，编译/单测命令留待清盘后复跑（未执行 `git commit`）。

## 根因定位与改动清单

### 1. 拖拽握把水平手势与桌面指针兼容 (`PtiloDetailSidebarModes.tsx`)
- **文件**: `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`
- **原问题**:
  - 旧 `PtiloSidebarResizeHandle` 的 `onMouseMove` 误读取了 `MouseEvent` 上不存在的 `e.pageX`（NSH `MouseEvent` 坐标字段为 `e.pagePosition.x`），导致桌面鼠标拖拽无响应且存在类型错误；且未接 `onPressDown` / `onPressUp`，桌面端不发 `onTouchStart` 时无法进入 tracking 状态。
- **修复**:
  - 抽取并导出纯状态机 `createSidebarResizeDragController`（严格区分超过 `DETAIL_RESIZE_DRAG_THRESHOLD = 6` 的水平拖拽调宽与轻点收起；拖拽释放后 `consumePressShouldCollapse()` 返回 `false` 防止误收起；`cancel()` 干净复位不触发 `onResizeEnd`）。
  - `PtiloSidebarResizeHandle` 完整接线 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel` + 桌面指针 `onPressDown` / `onPressUp` / `onMouseMove(e.pagePosition.x)` / `onMouseUp` / `onMouseLeave`，并在 `onMouseMove` 检测 `e.pointerType === "mouse" && e.pressedButton === null` 防止窗口外释放卡死拖拽态。
  - `PtiloSidebarModeSwitcher` 新增 `iconOnly?: boolean` 紧凑图标分段模式，并将 `ptilo_sidebar_toggle_expanded` 在 `compact || iconOnly` 下收敛为 `size="extraSmall"` 与短文案（`收起`/`展开`）。

### 2. 桌面侧栏真收起、34% 窄停靠顶栏防裁切与拖拽宽防回弹 (`DesktopDetailSidebarHost.tsx` + `App.tsx`)
- **文件**:
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`
  - `nsh/workbench/App.tsx`（448 行，严守 `<= 600` 行约束）
- **原问题**:
  - `DesktopDetailSidebarHost` 在 `metrics()` / `policy()` 中始终使用 `mediaLayout().recommendedSidebarWidth`（纵图被限制在视口 36%、横图被限制在 30%），导致用户手动拖拽握把调宽时会被方向推荐上限立即拉回。
  - `desktop_detail_docked_header` 在 34% 窄停靠宽（~401px @ 1180px 视口）下塞入带文字的 4 形态按钮 + `收起侧栏` + `模块排序` + `关闭`，右侧按钮易换行或被裁切。
  - `App.tsx` 调用 `DesktopDetailSidebarHost` 未传入 `sidebarWidth` / `onChangeSidebarWidth`，切换左右停靠形态时宽度丢失。
- **修复**:
  - 导出纯状态与密度契约函数：`resolveDesktopSidebarPresentationState`（`docked` 且 `expanded() === false` 严格进入 `collapsedEdgePill` 渲染边缘展开胶囊 `desktop_detail_sidebar_collapsed_edge_pill`，释放主工作区全宽）、`resolveDesktopSidebarHeaderDensity`（`< 460px` 自动切换 `iconOnlyModeSwitcher: true`）、`resolveDesktopSidebarActiveWidth`（用户手动拖拽后保持 `clampSidebarWidth(requestedWidth, vpWidth)`，不再被方向推荐宽度拉回）。
  - `desktop_detail_docked_header` 在窄停靠宽度自动传递 `iconOnly={true}` 给 `PtiloSidebarModeSwitcher`，配合 `flex-wrap` 与右侧操作组 `flexShrink: 0, marginLeft: "auto"`，保证 `模块排序` 与 `关闭` 完整可见无裁切。
  - `App.tsx` 新增 `detailSidebarWidth = signal<number>(DETAIL_SIDEBAR_DEFAULT_WIDTH)` 并接线至左右两侧 `DesktopDetailSidebarHost` 的 `sidebarWidth` / `onChangeSidebarWidth`。

### 3. 画师卡片左下角多余青色锯齿心形/收藏徽标遮挡头像定位与确认
- **根因定位**:
  - 该青色锯齿形心形徽标源自 `PtiloImageDetailPage.tsx` 在 `!props.wideLayout` 时挂载的移动端快捷转盘 `<VenireControlDial>`（绝对定位 `left-[12px] bottom-[16px]`，其收起态 `VenireControlDialThumb` 使用 `<Shape shape="softBurst" containerColor="secondaryContainer">` 青色锯齿底 + 默认首项 `DIAL_ACTION_SPECS[0]` 的 `FAVORITE` 心形图标）。
  - 桌面右停靠侧栏中 `wideLayout` 为 `false`，原本误渲染了该移动端悬浮转盘，直接压在画师卡片左下角头像上。
  - 经核查 `VenireDetailIdentityActionCard.tsx` 与 `PtiloDetailMediaModules.tsx` 内部无其他绝对定位遮挡层；`PtiloImageDetailPage.tsx` 已通过 `!props.wideLayout && props.showMobileControlDial !== false` 门控，`DesktopDetailSidebarHost.tsx` 已显式传入 `showMobileControlDial={false}`，并在单测中新增回归断言锁定该门控。
  - 严格未触碰 `ptilo_detail_ugoira_player.tsx`、`ptilo_ai_compare_viewer.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`。

## 新增与更新的纯 TS 单测（仅 `nsh/test`，零 `node:*`）
- `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.test.tsx`：新增 `createSidebarResizeDragController` 拖拽超阈值调宽不误收起、轻点收起、cancel 复位及 `PtiloSidebarResizeHandle` 触摸+桌面指针事件接线断言。
- `nsh/workbench/src/DesktopDetailSidebarHost.test.ts`：新增真收起状态机（`collapsedEdgePill`）、34% 窄停靠 `iconOnlyModeSwitcher` 密度切换、手动拖拽宽度防回弹及 `showMobileControlDial: false` 回归断言。

## 环境与待复跑说明（`/Volumes/BOX` 满盘告警）
- 本轮严守环境警示，**未执行**任何会写入 `/Volumes/BOX` 的 `cargo build/check/test` 或 `nsh build/check/test`。
- 宿主机清理 `/Volumes/BOX` 磁盘空间后，请复跑以下验证命令：
  ```bash
  cd nsh/workbench && nsh check --offline
  cd nsh/packages/venire-ui && nsh test src/components/detail/PtiloDetailSidebarModes.test.tsx
  cd nsh/workbench && nsh test src/DesktopDetailSidebarHost.test.ts
  ```
