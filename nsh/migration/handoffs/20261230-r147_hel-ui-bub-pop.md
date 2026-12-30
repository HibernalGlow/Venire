# V29-R147-HEL-UI-BUB-POP 只读审计报告

- **目标文件**：`nsh/packages/venire-ui/src/components/bubbles/VenireWorkspaceSwitcherPopover.tsx`（只读审计范围：前 300 行）
- **约束核验**：未改动业务代码、`App.tsx`（448行<=600）、`vendor/`、共享热点（`theme.json` / `venire-ui/src/index.ts` / `ledger/`）及 `done_queue.jsonl`；测试/构建/提交由宿主机 AGY 兜底。

## 1. 硬编码色值与主题 Token 建议

- **无裸 Hex / RGB**：主体已接入 `useVenireExpressiveTheme()`、`getBubbleScheme()`、`resolveWorkspaceTonalColors()` 及 `hexWithAlpha()`。
- **字面量颜色**：`borderColor: tonal().outline ?? "transparent"` → 建议收敛至语义常量或主题 token。
- **硬编码 Alpha 魔数**：
  - 面板描边 `hexWithAlpha(scheme().outlineVariant, 0.42)` → 抽为 `panelBorder` / `outlineSubtleAlpha`。
  - Scrim 遮罩 `overlayColor(0.24 * enter())` → 对齐 M3 scrim token（避免魔法数）。
  - 浅色 halo `overlayColor(0.18)` → 建议改用标准 Elevation 6 / `scheme().shadow` token。
- **默认主题模式**：`props.themeMode?.() ?? "energy"` → 建议确认是否应从 `expressive()` 上下文派生默认值。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **动效（中高）**：已复用 `expressive_motion`（`resolveVenireMotionSpec("overlayPopover")`、`resolveM3MotionToken`、`resolveBridgedM3LayoutSpring`、`configureVenireLayoutSpring`、`evaluateVenireSpringCurve`、`useVenireMotion`）并支持 `systemReducedMotion` / `reducedMotion` 降级。
  - **缺口 A**：Mode 1 `popupStartingClass` / `popupEndingClass` 写死 `opacity-0 scale-95`，未精确联动 `spec.enterScale`。
  - **缺口 B**：Mode 2 用静态估算 `estH = 286` 计算 top-left pivot 偏移 (`dx/dy`)，列表项增减时会产生缩放锚点漂移；需考虑动态高度测量或原生 anchor transform。
- **圆角（低）**：手写 `groupedItemRadii(index, totalCount)`（`16`/`4`）、面板 `borderRadius: 26`、halo `borderRadius: 32`；建议收敛至 `nsh-m3 0.3.3` Shape token 或共享 `VenireShapes.groupedItemRadius`。
- **控件（低）**：
  - 仅外层 Mode 1 复用 `Popover` (`nsh/base`)。
  - 全屏按钮（注释 `M3EIconButton xs tonal round`）为手写 `<View role="button">` + 自绘 `<Canvas>` `FullscreenGlyph` → 建议替换为 `nsh-m3 0.3.3` `IconButton` + `VenireGlyph`。
  - 底部「管理 / 新建工作空间…」按钮与列表项为手写 `<View role="button">` → 底部按钮可复用 `nsh-m3 0.3.3` `Button`（tonal pill），计数角标与行内徽章可评估复用 `Badge`。
  - 缺少按压/悬停/焦点 state layer（ripple）视觉反馈。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 原文案 | 建议 `nsh-i18n` Key | 说明 |
| --- | --- | --- |
| `"切换工作空间"` (`menuTitle` 默认值) | `bubbles.workspaceSwitcher.title` | 面板标题 |
| `"管理 / 新建工作空间…"` (`manageLabel` 默认值) | `bubbles.workspaceSwitcher.manageAction` | 底部管理按钮与 A11y |
| `"当前"` (`currentBadgeLabel` 默认值) | `bubbles.workspaceSwitcher.currentBadge` | 当前项徽章 |
| `"切换全屏工作区"` | `bubbles.workspaceSwitcher.toggleFullscreenA11y` | 头部按钮 A11y |
| `` `切换到工作空间 ${ws.name}` `` | `bubbles.workspaceSwitcher.switchToA11y` | 带 `{ name }` 插值 |
| `"关闭工作区切换面板"` | `bubbles.workspaceSwitcher.dismissScrimA11y` | Mode 2 Scrim A11y |

- **附加项**：`ws.pinned ? `${ws.name} ★` : ws.name` 建议改用置顶图标 + A11y 语义，避免读屏器直接读出星号。

## 4. 最小单测缺口

1. **动效纯函数**：`resolveWorkspaceSwitcherMotionSpec`（tier + reducedMotion 覆盖）、`resolveWorkspaceSwitcherProgress`（`t=0/0.5/1` 边界夹紧、`isInstant` 短路）、`resolveWorkspaceSwitcherPopoverClasses`（3 分支 class 输出）、`resolveWorkspaceSwitcherTransform`（缩放与 pivot `dx/dy` 偏移）。
2. **圆角计算**：`groupedItemRadii`（未导出）覆盖 `totalCount=1`、首项、中项、末项。
3. **事件与拦截**：`onSelectWorkspace`、`onToggleFullscreen`、`onManageWorkspaces`、`onBackPress` 返回 `true` 拦截 `onDismiss`/`onCancel`、以及 `onOpenChange(false)` 触发 dismiss。
4. **渲染分支与边界**：空列表 `workspaces=[]`、`showManageAction=false`、`isCurrent` 覆盖 `ws.badgeText`、`ws.subtitle` 显隐、Mode 1 (`trigger`) 与 Mode 2 (`enterProgress=0` 隐藏)。
5. **结构卫生（顺手记录）**：`import { getBubbleScheme, ... } from "./types"` 位于文件第 133 行，后续重构建议上移至顶部 import 区块。
