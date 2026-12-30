# V29-R147-HEL-UI-CHR-SEG · `VenireSegmentedBar.tsx` 只读审计

- 目标文件：`nsh/packages/venire-ui/src/components/chrome/VenireSegmentedBar.tsx`
- 审计范围：全文（含 `VenireSegmentedBar`、`VenireFullscreenWorkspaceSegments`、`sampleSegmentedMotionProgress`）
- 约束确认：仅使用 `view_file` / `write_to_file`；未改动 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx`、`done_queue.jsonl`。

## 1. 硬编码色值与主题 Token 建议

| 位置 | 现状 | 风险 | 建议 Token |
| --- | --- | --- | --- |
| `VenireSegmentedBar` Energy 渐变 wash | `dark ? 0.24 : 0.16` / `dark ? 0.12 : 0.08` | 与主题透明度解耦 | `chrome_tokens` 补充 `segmentWashStartAlpha` / `segmentWashEndAlpha` |
| `VenireSegmentedBar` 激活 pill 描边 | Energy `0.36/0.28`；M3E `0.42/0.34` | 亮暗模式微调分散 | `segmentActiveRimAlpha`（按 `energy`/`m3e` × `dark`） |
| `VenireSegmentedBar` 默认色族 | `nearestOpt?.family ?? "blue"` | 隐式回退硬编码 | `FREYA_PTILO_DEFAULTS` 或 `DEFAULT_ENERGY_FAMILY` |
| `VenireFullscreenWorkspaceSegments` 阴影 | `shadowColor = "rgba(0,0,0,0.38)"` | 绕过主题 scrim/shadow | `hexToRgba(palette.shadow, 0.38)`（`palette.scrim` 系） |
| `VenireFullscreenWorkspaceSegments` 单段填充 | `fillStyle = "#FFFFFF"` | 亮背景对比度风险 | `palette.onPrimary` 或 `workspacePillSingleFill` |
| `VenireFullscreenWorkspaceSegments` 内高光条 | ``rgba(255,255,255,${amt})`` | 硬编码纯白 RGB | `hexToRgba(palette.onPrimary, amt)` |
| `FullscreenWorkspaceSegmentItem` 起止色 | 调用方直传 `startColor`/`endColor` | 缺校验/回退 | 增加色值回退至 `VENIRE_ENERGY_FAMILIES` |

## 2. `nsh-m3@0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **动效复用与关键缺陷**：
  - 已复用 `expressive_motion`（`resolveVenireMotionSpec`、`resolveM3MotionToken`、`configureVenireLayoutSpring`、`evaluateVenireSpringCurve`、`useVenireMotion`）并支持 `reducedMotion` / `isInstant` / `!enableSpatialTransform` 降级。
  - **Bug（死动画）**：`slideAnim = createAnimatedValue(selectedIdx())` 在 `effect()` 中调用了 `slideAnim.spring(...)`，但 `Canvas.draw` 内未使用 `slideAnim`，而是直接传了 `curIdx`（`props.animatedIndexOverride ? props.animatedIndexOverride() : curIdx`），运行时无滑动过渡。
  - **参数不一致**：`sampleSegmentedMotionProgress` 默认 `durationMs=240, stiffness=380.0, damping=39.0`（及内部系数 `0.55`），与文件头注释的 `VenireMotion.fastSpatial`（`stiffness=620, damping=49.85, mass=1.0`）不一致。
  - **缺降级**：`VenireFullscreenWorkspaceSegments` 未接入 `useVenireMotion` / `reducedMotion`，仅依赖外部 `morphAmounts` 或 `1.0 : 0.0` 跳变。
- **圆角与尺寸**：
  - `VenireSegmentedBar` 硬编码 `height=38`、`spacing=2`、`innerCorner=8`、`segmentWidth=40|84`、`pl-[6px]`、`text-[13px]`、glyph `16`；建议将 `innerCorner=8` 对齐 M3E `Shape.small`、pill 对齐 `Shape.full`。
  - `VenireFullscreenWorkspaceSegments` 硬编码 `segmentExtent=44`、`40×4`、`32+8*amt`、`4+4*amt`、`16*amt×2`、`shadowBlur=3`、渐变停点 `[0.36, 0.76]`。
- **控件复用与无障碍**：
  - 当前为纯 `<Canvas>` + `<View role="button">` 手写实现，未复用 `nsh-m3@0.3.3` `SegmentedButton` / `ButtonGroup`。
  - 外层缺 `role="tablist"` / `role="radiogroup"`；项缺选中态语义（如 `accessibilityState.selected`）；`VenireFullscreenWorkspaceSegments` 缺 `onKeyDown` 键盘导航。

## 3. 硬编码文案与 `nsh-i18n` Key

- `VenireSegmentedBar`：无组件内硬编码展示文案（`opt.label` 由调用方传入，需调用方保证 i18n）。
- `VenireFullscreenWorkspaceSegments`：
  - `` `管理工作区 ${item.id}` `` → 建议 `chrome.workspaceSegment.manage`（参数 `{ title: item.title, id: item.id }`；现直接暴露内部 `item.id`，应优先用 `item.title`）。
  - `` `切换到工作区 ${item.id}` `` → 建议 `chrome.workspaceSegment.switch`（参数 `{ title: item.title, id: item.id }`；同上）。

## 4. 最小单测缺口

1. **动效映射纯函数**：覆盖 `resolveTopBarNavMotionRole` / `resolveTopBarNavMotionSpec` / `resolveTopBarNavM3Token` 全部 4 个 `TopBarNavMotionTarget`（`tab`/`workspace`/`overflow`/`layout`）及 `systemReducedMotion` / `explicitReducedMotion` 降级。
2. **指示器与采样**：`resolveSegmentedIndicatorIndex` 在 `isInstant` / `!enableSpatialTransform` 下瞬跳 `selectedIndex`，否则透传 `rawAnimatedIndex`；`sampleSegmentedMotionProgress` 覆盖 `tMs<=0`、`tMs>0` 瞬跳、边界钳制及传入 `spec`。
3. **滑动动画回归**：补测运行时非 `animatedIndexOverride` 路径下 `slideAnim` 是否实际驱动 `Canvas` 插值。
4. **交互与显示模式**：`VenireSegmentedBar` 的 `expanded` / `compact` / `selectedOnly` 标签显隐、`ArrowLeft` / `ArrowRight` / `Enter` / `Space` 边界处理。
5. **全屏分段条**：`VenireFullscreenWorkspaceSegments` 单项（`isSingle`）vs 多项分支、点击已选触发 `onManage` / 未选触发 `onSelect`、`morphAmounts` 钳制 `[0, 1]` 及 `accessibilityLabel` i18n 输出。

## 5. 宿主机 AGY 兜底建议

- 后续若修复 `slideAnim` 死动画、替换硬编码 `#FFFFFF` / 阴影 / 中文 `accessibilityLabel`，请由宿主机 AGY 执行对应测试、构建与提交。
