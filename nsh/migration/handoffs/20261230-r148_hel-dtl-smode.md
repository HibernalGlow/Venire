# V29-R148-HEL-DTL-SMODE 只读审计

- 目标：`nsh/packages/venire-ui/src/components/detail/PtiloDetailSidebarModes.tsx`（含纯函数契约与 4 形态宿主）
- 约束确认：只读审计，未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`；未运行构建/测试。

## 1. 硬编码色值与主题 token 建议
- **零裸 hex / rgb**：文件内无 `#xxx`、`rgb()`、`rgba()` 字面量，颜色已全部经由 `useVenireExpressiveTheme().colors`（`c()`）获取。
- **alpha 透明度硬编码（建议收口至 `detail_tokens`）**：
  - `detailHexAlpha(c().surfaceContainerHigh, 0.85)`（模式胶囊未激活背景）
  - `detailHexAlpha(c().primary, 0.35)`（激活胶囊描边）
  - `detailHexAlpha(c().outlineVariant, 0.28 / 0.25 / 0.2)`（胶囊、卡片、拖拽栏、停靠槽边框）
  - `detailHexAlpha(c().onSurfaceVariant, 0.35 / 0.45)`（握把与拖拽条）→ 可对齐 `c().outline` 或专用 handle token
  - `detailHexAlpha(c().primaryContainer, 0.85)` / `detailHexAlpha(c().surfaceContainerHigh, 0.92)`（悬浮拖拽栏背景）
  - `detailHexAlpha(c().secondaryContainer, 0.55)`（占位卡片图标底）
  - `detailHexAlpha(c().surfaceContainerLowest, metrics().scrimOpacity)`（悬浮遮罩）→ 建议改用 `c().scrim` token
- **圆角与字号**：`borderRadius: 999 / 28 / 24`、`fontSize: 11/12/13/16/26` 为局部常量，后续可按需接入统一 shape/type token。

## 2. `nsh-m3 0.3.3` Expressive 复用度
- **已复用**：
  - `Button`（`variant="tonal"`，`size="extraSmall" | "small"`）：展开/收起侧栏、占位卡「展开详情」、折叠边缘胶囊。
  - `Card`（`variant="outlined"`）：`PtiloSidebarPlaceholder`。
  - `expressive_motion`（`resolveM3MotionToken`、`resolveVenireMotionSpec`、`evaluateVenireSpringCurve`、`buildVenireTransitionStyle`、`configureVenireLayoutSpring`、`useVenireMotion`）已对齐 `nsh-m3@0.3.3` 临界阻尼 spring 与 `reducedMotion` 降级。
- **待收敛的手写 M3 原语**：
  - `PtiloSidebarModeSwitcher` 模式胶囊：当前为手写 `<View role="button">`，可评估替换为 `nsh-m3` `FilterChip` / `SegmentedButton`。
  - `PtiloFloatingDragHeader` 4 个操作按钮（停靠左/居中/停靠右/关闭）：当前为手写 `<View role="button">` + Unicode 符号，建议迁移至 `IconButton`。
  - 图标载体：多处使用 Unicode 字符（`◧`、`◨`、`▣`、`✕`、`‹`、`›`），跨平台字体渲染存在差异，建议替换为统一矢量图标。
  - 悬浮遮罩 `ptilo_sidebar_overlay_scrim`：手写全屏 `<View role="button">`，保留拖拽吸附逻辑前提下可评估复用 `nsh-m3` overlay/scrim。

## 3. 硬编码文案与 `nsh-i18n` key 建议
| 组件 | 硬编码文案 / a11y | 建议 `nsh-i18n` key |
|---|---|---|
| `PtiloSidebarModeSwitcher` | ``切换侧边栏形态：${item.label}`` | `detail.sidebar.switchModeA11y` |
| `PtiloSidebarModeSwitcher` | `展开` / `收起` | `detail.sidebar.expandShort` / `collapseShort` |
| `PtiloSidebarModeSwitcher` | `展开侧栏` / `收起侧栏` | `detail.sidebar.expand` / `collapse` |
| `PtiloSidebarResizeHandle` | `拖拽调整侧栏宽度，轻点收起` | `detail.sidebar.resizeHandleA11y` |
| `PtiloFloatingDragHeader` | `松开停靠左侧` / `松开停靠右侧` | `detail.sidebar.releaseDockLeft` / `releaseDockRight` |
| `PtiloFloatingDragHeader` | `拖拽移动悬浮窗` | `detail.sidebar.dragFloatingHint` |
| `PtiloFloatingDragHeader` | `停靠左侧` / `悬浮居中` / `停靠右侧` | `detail.sidebar.dockLeft` / `floatCenter` / `dockRight` |
| `PtiloSidebarPlaceholder` | `尚未选择作品` | `detail.sidebar.placeholderTitle` |
| `PtiloSidebarPlaceholder` | `点击任意插画，就在这里查看标题、画师、标签与评论。` | `detail.sidebar.placeholderBody` |
| `PtiloSidebarPlaceholder` | `拖拽边缘调宽 · 轻点握把收起` | `detail.sidebar.placeholderHint` |
| `PtiloSidebarPlaceholder` | `展开详情` | `detail.sidebar.expandDetail` |
| `PtiloDetailSidebarModes` | `展开 ›` / `‹ 展开` | `detail.sidebar.expandEdgeLeft` / `expandEdgeRight` |
| `PtiloDetailSidebarModes` | `点击遮罩收起详情侧栏` | `detail.sidebar.scrimDismissA11y` |

注：`item.label` / `item.shortLabel` 来自 `detail_sidebar_modes_contract`，需同步纳入 i18n 盘点。

## 4. 最小单测缺口
1. **Motion 映射**：`resolveDetailSidebarMotionRole` / `resolveDetailSidebarM3Token` 覆盖 4 形态（`dockedLeft`/`dockedRight`→`navWorkspace`，`floatingCenter`→`overlayDialog`，`fullFloating`→`overlaySheet`）。
2. **降级与钳位**：`resolveDetailSidebarMotionSpec` + `resolveDetailSidebarProgress` 验证 `systemReducedMotion` / `explicitReducedMotion` / `tier==="off"` 返回 `durationMs: 0`、`isInstant: true`、进度严格吸附 `0 | 1`，并验证越界 `rawProgress` 钳位。
3. **变换样式**：`computeDetailSidebarPanelTransform` / `resolveDetailSidebarPanelStyle` 验证 `reducedMotion` 无 `transform`，`floatingCenter` 输出 `scale(...)`，`dockedLeft`/`dockedRight` 输出反向 `translateX`。
4. **拖拽握把控制器**：`computeSidebarResizeSignedDelta`（左右符号反转）与 `createSidebarResizeDragController`（阈值下轻点触发收起、超阈值拖拽屏蔽收起并回调 `onResizeDelta`/`onResizeEnd`、`cancel()` 状态重置、忽略非有限 `pageX`）。
5. **宿主不变量（建议宿主机 AGY 补烟雾测）**：模式切换时 `ptilo_sidebar_slot_background` 不卸载；`keepPlaceholderWhenCollapsed` 渲染占位卡而非边缘胶囊。
