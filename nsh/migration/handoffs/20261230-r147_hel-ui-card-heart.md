# V29-R147-HEL-UI-CARD-HEART 只读审计

- **审计目标**：`nsh/packages/venire-ui/src/components/cards/PtiloBookmarkHeartButton.tsx`（141 行，全文已读）
- **审计范围**：只读审计，未修改源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 或 `done_queue.jsonl`。

## 1. 硬编码色值与主题 Token 建议

| 位置 | 当前实现 | 问题与建议 |
| --- | --- | --- |
| L131 | `ctx.strokeStyle = "rgba(255, 255, 255, 0.70)"` | 硬编码 white70。建议改为 overlay 语义 token（如由 `theme().colors.onSurface` / `onPrimary` 派生透明度），并可选增加 `inactiveColor?: string` prop 以适配浅色背景。 |
| L37 | `props.color ?? theme().colors.tertiary` | 已接入主题 token，保持现状即可。 |

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **控件复用**：当前为裸 `<View role="button">` + `<Canvas>` 手绘贝塞尔心形，未复用 `nsh-m3` `IconButton` / `Icon`；缺失 M3 原生状态层（hover / pressed ripple / focus ring）。建议评估保留 `Canvas`（保 1:1 矢量形态与 `32×32` 紧凑尺寸）但外层替换为 `nsh-m3` toggle `IconButton`。
- **圆角 Token**：L102 `borderRadius: 999` 为硬编码魔数，建议替换为 `theme().shapes.full`（或 `nsh-m3` full capsule token）。
- **动效复用与风险**：
  - 已接入 `useVenireMotion`、`configureVenireLayoutSpring("surfaceCard", ...)`、`resolvePtiloCardMotionSpec("bookmarkPulse", ...)`、`evalBookmarkHeartScale` 及 `PTILO_CARD_NSH_SPRINGS.defaultSpatial`，并尊重 `systemReducedMotion` / `reducedMotion`。
  - L61–L70 使用 `setInterval(..., 16)` 逐帧更新 `pulseScale`，**缺少卸载清理**（无 `onCleanup(() => clearInterval(...))`），存在卸载后定时器泄漏风险。
  - L104–L106 同时设置了 `transitionProperty: "transform"` 与 `setInterval` 逐帧 `scale`，易产生双层阻尼叠加；建议收敛为单一驱动源。
  - 收藏/未收藏态色值切换为瞬切，未配 color effect transition。

## 3. 硬编码文案与 `nsh-i18n` Key

| 位置 | 当前实现 | 建议 `nsh-i18n` Key |
| --- | --- | --- |
| L95 | `accessibilityLabel={props.accessibilityLabel ?? "收藏"}` | 硬编码中文，且未区分收藏状态。建议按 `bookmarked()` 映射 `card.bookmark.add`（收藏）/ `card.bookmark.remove`（取消收藏），保留 `props.accessibilityLabel` 外部覆写优先。 |

## 4. 最小单测缺口

1. **点击与状态切换**：`onPress` 调用 `onToggle`；`false -> true` 触发脉冲缩放，`true -> false` 立即重置 `scale=1.0`。
2. **尺寸变体**：`compact=true`（`32×32` / `16×16`）与默认 `compact=false`（`40×40` / `18×18`）。
3. **动效降级与覆写**：`reducedMotion` / `systemReducedMotion` / `isInstant` 时跳过脉冲并锁定 `scale=1.0`；`scaleOverride` 与 `motionTier` 覆写生效。
4. **主题与无障碍**：默认取 `theme().colors.tertiary`、`props.color` 优先；`accessibilityState.pressed` 与 `bookmarked()` 一致；`accessibilityLabel` 默认值与外部覆写。
5. **定时器生命周期**：连续快速点击时清理前一次 `animTimer` 不重叠；卸载时清理 timer（需先补 `onCleanup` 后覆盖）。

## 5. 后续交接

- 测试、构建与提交由宿主机 AGY 兜底执行。
