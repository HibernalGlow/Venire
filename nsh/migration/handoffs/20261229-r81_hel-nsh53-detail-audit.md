---
id: 20261229-r81_hel-nsh53-detail-audit
from: group-hel-audit
to: coordinator
task: NSH-53
type: handoff
status: open
created: 2026-12-29 07:19
---

## 摘要

完成 `backlog/tasks/nsh-53 - 详情侧边栏常驻全形态复原-全局轮播图-横纵图自适应响应式与返回互动细节闭环.md` 在 `4a6915ad`（补完 `fullFloating` 拖拽位移）之后的只读核查。**未修改任何源码，未执行 `git commit`**。`NSH-53` 保持 `In Progress`；虽然底层纯函数/组件已大多就位，但在「宿主接线、手势事件绑定、跨页面复用、`~/.freya/` 持久化、实机 4-Panel 截图验收」五个方面仍有明确闭环缺口。

## 实测与验收证据

- **Zeron CLI 状态检查**：`/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`（当前无法通过 Zeron IPC 跑实机截图与 4-Panel parity）
- **基线提交核查**：`git show 4a6915ad --stat`（2 files, +87 / -3）：
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`：为 `PtiloFloatingDragHeader` 新增 `ptilo_floating_drag_handle` 并绑定 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel` 回调，派发增量至 `props.onDragDelta(dx, dy)` 与 `props.onDragEnd?.()`。
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`：接入 `localFloatingPos` / `floatingPosition` / `onChangeFloatingPosition`、`clampFloatingPosition`、`handleFloatingDragDelta`、`handleFloatingDragEnd`（按 `metrics().snapHint` 自动停靠），并修正 tab 缩略图字段为 `art.previewUrl`、在 `fullFloating` 模式下补齐 `position: "absolute", left: m.left, top: m.top`。
- **关键文件行数红线检查**（`AGENTS.md` 要求 `App.tsx <= 600`、自有文件 `<= 1000`）：
  - `nsh/workbench/App.tsx`：`437` 行（合规）
  - `nsh/workbench/src/DesktopDetailSidebarHost.tsx`：`434` 行（合规）
  - `nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`：`933` 行（接近 `1000` 行硬上限，后续改动建议拆分）
  - `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`：`750` 行（合规）
  - `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarousel.tsx`：`613` 行（合规）
  - `nsh/packages/venire-ui/src/components/chrome/VenireFloatingBackButton.tsx`：`239` 行（合规）
- **工作区状态**：当前仓库存在其他并行任务未提交改动（`git status --short`），本次未触碰任何源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts` 或 `ledger/`。
- **4-Panel Parity / Motion Filmstrip / `nsh test`**：本轮为只读核查且 Zeron IPC 未监听 `127.0.0.1:27654`，未采集新截图与四联图；待宿主执行 `r65_neon_nsh53_sidebar` harness 实测（参考 `20261229-r65_neon-nsh53-sidebar.md` 命令）。

## 五大验收项（AC）剩余闭环缺口清单

### AC #1：横屏常驻详情侧边栏全形态、带图多标签与组件顺序持久化

已就位：四形态（`dockedLeft` / `dockedRight` / `floatingCenter` / `fullFloating`）策略与布局计算、`PtiloFloatingDragHeader` 拖拽增量与松手边缘吸附（`4a6915ad`）、`PtiloDetailSidebarTabStrip`（含 `previewUrl` 缩略图与样式循环切换）、`PtiloDetailModuleOrderCustomizer`。

**剩余缺口**：
1. **`App.tsx` 未接入持久化与切 tab 回调**：`nsh/workbench/App.tsx:360-383` 调用 `<DesktopDetailSidebarHost>` 时**仅传入** `viewportWidth`、`mode`、`expanded`、`onChangeMode`、`onToggleExpanded`；未传入 `viewportHeight`、`sidebarWidth`、`floatingPosition`、`moduleOrderJson`、`onChangeSidebarWidth`、`onChangeFloatingPosition`、`onSelectArtworkId`、`onSaveModuleOrderJson`。结果：
   - 内部组件顺序修改无法落盘到 `~/.freya/`；
   - 点击多标签切换或关闭当前 tab 时 `props.onSelectArtworkId?.(...)` 为空操作，无法真正切换作品；
   - `detailSidebarMode`、`sidebarWidth`、`floatingPosition` 均为内存态（`signal`），重启丢失。
2. **`DesktopDetailSidebarHost` 未把排序后的 `localModules` 传给 `PtiloImageDetailPage`**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx:369-396` 虽然维护了 `localModules` 并触发 `props.onSaveModuleOrderJson?.(json, next)`，但没有将其映射为 `moduleOrder` 传给 `<PtiloDetailViewHost>` / `<PtiloImageDetailPage>`，因此排序编辑器保存后**视图渲染顺序不会联动变化**。
3. **`PtiloSidebarResizeHandle` 缺少拖拽事件绑定**：`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx:252-302` 仅绑定 `onPress={handleRelease}`（轻点收起），未绑定 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onTouchCancel`，`dragging` 恒为 `false`，导致 `props.onResizeDelta` 在真机/桌面拖拽时**永远不会被触发**。
4. **`fullFloating` 模式下缺少模块排序入口与形态切换一致性**：`nsh/workbench/src/DesktopDetailSidebarHost.tsx:257-297` 在 `fullFloating` 下用 `PtiloFloatingDragHeader` 替代了顶栏，隐藏了 `desktop_detail_module_order_toggle`（仅保留停靠左/居中/右/关闭按钮）。
5. **常驻空态占位未在工作台宿主显示**：`DesktopDetailSidebarHost.tsx:413` 在 `!props.detailData() || !props.artwork()` 时直接返回 `null`，未渲染 `PtiloSidebarPlaceholder`；当桌面端常驻侧栏打开但尚未选中作品时无占位态。

### AC #2：全局通用轮播图（`VenireGlobalCarousel`）

已就位：`VenireGlobalCarousel.tsx`（613 行）已实现 `onKeyDown`（键盘切换）、`preloadRadius` / `getPreloadNeighborIndices`（邻页预加载）、`showArrows`、`showThumbnails`（`Scroll horizontal`）、`indicatorMode`、空态/错误态/重试；并在 `PtiloDetailMediaModules.tsx:697` 与 `VenireGlobalCarouselShowcase.tsx:80` 使用。

**剩余缺口**：
1. **未接入滚轮与左右滑动拖拽手势**：`git grep` 显示 `VenireGlobalCarousel.tsx` 仅绑定了 `onKeyDown`（第 359 行），未见 `onWheel`、`onTouchStart` / `onTouchMove` / `onTouchEnd` 等左右滑动手势绑定；缩略图条 `Scroll horizontal` 可横向滚动，但主舞台缺少滑动翻页与滚轮切换。
2. **复用面仍局限于详情页与 Showcase**：除 `PtiloDetailMediaModules.tsx`（详情页）与独立 `VenireGlobalCarouselShowcase.tsx` 外，暂未在其他业务页面（如发现/社区/画廊/多图卡片预览）发现生产复用点（若 AC #2 严格要求「Showcase」可算 1 处，否则建议再接入 1 个非详情业务页）。

### AC #3：横屏 / 悬浮模式下纵图 & 横图自适应响应式布局

已就位：`PtiloResponsiveMediaLayout.ts` 已实现 `autoYieldByOrientation`、`recommendedSidebarWidth`、`portrait`/`landscape`/`square`/`panorama` 分类与避让计算，`DesktopDetailSidebarHost.tsx:148-159` 已调用 `computeResponsiveMediaLayout`。

**剩余缺口**：
1. **`PtiloResponsiveMediaStage` 未在生产页面接入**：`git grep` 显示 `PtiloResponsiveMediaStage` 目前仅在自身文件与 `PtiloResponsiveMediaLayout.test.tsx` 中被引用，尚未真正挂载到 `DesktopDetailSidebarHost` 或 `App.tsx` 的主舞台容器中。
2. **缺少真实 `viewportHeight` 传递**：`App.tsx:360-383` 未向 `DesktopDetailSidebarHost` 传 `viewportHeight`，宿主退回到估算值 `Math.round(vpWidth() * 0.64)`（`DesktopDetailSidebarHost.tsx:144`），在超宽屏或竖屏分栏下会导致媒体占比与悬浮面板高度偏差。
3. **缺少实机截图与零裁切核验**：待宿主在 `960×604` 与 `292×604` 下跑 `SidebarModesRealParity.test.tsx` 并生成 4-Panel 对比图。

### AC #4：移动端 Predictive Back 与桌面端悬浮返回按钮

已就位：
- 移动端：`nsh/workbench/src/appMobileShell.ts` 已通过 `BackHandler.on("press", ...)` 接入 `resolvePredictiveBackStep`，并在 `App.tsx:188-197` 完成根级绑定（优先关闭自定义面板 → 切换器弹窗 → 详情页 → 返回推荐页）。
- 桌面端：`VenireFloatingBackButton.tsx` 已实现并在 `PtiloReaderDetailAdapter.tsx:389` 与 `PredictiveBackShowcase.tsx:103` 挂载。

**剩余缺口**：
1. **桌面端悬浮返回按钮未接入工作台详情页**：`VenireFloatingBackButton` 目前仅在阅读器适配器（`PtiloReaderDetailAdapter.tsx`）和 `PredictiveBackShowcase.tsx` 使用，未在 `PtiloImageDetailPage` / `DesktopDetailSidebarHost` 中挂载。
2. **`toPredictiveBackNavId` 路由映射过于收敛**：`nsh/workbench/src/appMobileShell.ts:127-132` 仅保留 `"recommend" | "discover" | "search" | "me"`，其余所有路由（如 `ranking` / `following` / `library` / `settings` / `quickReview`）均被归入 `"search"`，建议核对是否符合预期返回层级。
3. **缺少二级子面板/评论抽屉返回联动**：`App.tsx` 的根级返回未感知详情侧栏内部 `drawerPanel`（如评论面板）或 `orderEditorOpen`，打开时直接按返回会关闭整个详情页而非先收起子面板。

### AC #5：详情互动细节闭环（标签分组、评论区、左右滑动手势）

已就位：`PtiloDetailTagGroups` 已接入 `PtiloDetailMediaModules.tsx:429`；`PtiloDetailCommentsPane` 已接入 `PtiloDetailMediaModules.tsx:130`；`PtiloDetailSwipeContainer` 已包裹 `PtiloImageDetailPage.tsx:647`。

**剩余缺口**：
1. **工作台宿主未接入评论区真实互动回调**：`PtiloImageDetailPage.tsx` 暴露了 `commentsFloors`、`onSendComment`、`onToggleCommentLike`、`onLoadCommentReplies`、`onLoadMoreComments`，但 `DesktopDetailSidebarHost.tsx:55-86` 的 `PtiloDetailViewHost` **均未透传**，因此工作台详情页仍停留在静态 `artwork.comments` 只读卡片分支，无法发送/点赞/展开回复/分页加载更多。
2. **`PtiloDetailCommentsAndSwipe.tsx` 缺少原生触摸/指针滑动事件绑定**：`git grep` 未在该文件中命中任何 `onTouchStart` / `onTouchMove` / `onTouchEnd` / `onPointer*` / `onWheel` / `onKeyDown` 事件绑定；`PtiloDetailSwipeContainer` 目前需确认是否仅靠按钮/纯函数驱动而未接入实际手势拖动与边界回弹。
3. **缺乏宿主 `nsh check` 与全量 `nsh test` 实跑凭证**：待宿主机具备 `cargo` + `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target` 后统一复跑 `nsh check` 与详情相关单测。

## 涉及改动文件

- 仅新增本只读核查 handoff：`nsh/migration/handoffs/20261229-r81_hel-nsh53-detail-audit.md`（**未修改任何源码，未 `git commit`**）

## 建议后续修复优先级（供协调者派单）

- [ ] **P0（接线闭环）**：在 `DesktopDetailSidebarHost.tsx` 把排序后的 `localModules` 映射为 `moduleOrder` 传入 `PtiloDetailViewHost`；在 `App.tsx` 补传 `viewportHeight`、`onSelectArtworkId`、`moduleOrderJson` / `onSaveModuleOrderJson`、`sidebarWidth` / `floatingPosition` 持久化到 `~/.freya/`。
- [ ] **P0（真实手势）**：为 `PtiloSidebarResizeHandle` 补齐 `onTouchStart/Move/End/Cancel` 拖拽调宽事件；核查并补齐 `PtiloDetailCommentsAndSwipe.tsx` 与 `VenireGlobalCarousel.tsx` 的左右滑动/滚轮事件绑定。
- [ ] **P1（评论与返回闭环）**：在 `PtiloDetailViewHost` / `backendController` 接入评论区 `commentsFloors` 与发送/点赞/回复/分页回调；在根级返回与 `fullFloating` 模式下处理子面板（评论抽屉 / 模块排序编辑器）优先关闭。
- [ ] **P1（桌面悬浮返回 & 响应式舞台）**：评估将 `PtiloResponsiveMediaStage` 与 `VenireFloatingBackButton` 接入详情页或明确边界；为 `PtiloDetailSidebarModes.tsx`（933 行）预留拆分空间，防触碰 1000 行红线。
- [ ] **P2（实机验收）**：在 Zeron IPC 监听与宿主机 `cargo` 就绪后，跑通 `r65_neon_nsh53_sidebar` harness、`nsh check --offline`、全部 `NSH-53` 单测与 4-Panel parity（`Match(<=12px) >= 95%`）。
