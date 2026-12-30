# V29-R147-HEL-UI-BUB-SIDE 只读审计报告

- **目标文件**：`nsh/packages/venire-ui/src/components/bubbles/VenireSidebarWorkspaceBubbles.tsx`（共 283 行，已完整读取）
- **约束核对**：只读审计，未改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- **无裸 Hex / RGB**：未出现 `#xxxxxx`、`rgb()`、`rgba()` 字面量，主色系已绑定 `scheme()`（回退 `getBubbleScheme(isDark, themeMode ?? "calm_m3e", expressive().colors)`）。
- **硬编码透明度 / 语义建议**：
  - L159 `"transparent"`：`props.translucent` 透明底色，可保留。
  - L170 `hexWithAlpha(scheme().outlineVariant, 0.55)`：分割线透明度 `0.55` 硬编码 → 建议收拢至 `VenireEnergyBubbleScheme` 或主题 divider token（如 `dividerOutline`）。
  - L200 `hexWithAlpha(s.onSurface, s.isDark ? 0.08 : 0.05)`：暗/亮态 state-layer 透明度 `0.08`/`0.05` 硬编码 → 建议复用 M3 state-layer token（hover/tonal overlay）。
  - L202 / L210 / L265 / L273 `lerpHex(...)`：端点均取自 `scheme()`（`surfaceContainerHigh`→`primaryContainer`、`onSurfaceVariant`→`onPrimaryContainer`、`secondaryContainer`→`primary`、`onSecondaryContainer`→`onPrimary`），建议随 `nsh-m3` 主题动画能力统一收口。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **动效（部分复用）**：
  - 已复用 `configureVenireLayoutSpring` / `resolveVenireMotionSpec` / `useVenireMotion`（对齐 critically-damped zero-overshoot springs）。
  - `resolveSidebarBubbleMotionSpec` 正确映射 `bar→navWorkspace`、`item→microEffect`；`resolveSidebarBubbleProgress` 在 `isInstant` 或缺省进度时严格吸附 `0/1`（`reducedMotion` 降级合规）。
  - **缺口**：`onPress` 调用 `configureVenireLayoutSpring`，但未传 `barExpandProgress` 时颜色 `lerpHex` 仍直接跳变，缺乏组件级连续过渡。
- **圆角 / 排版 / 间距**：
  - 溢出胶囊使用 `rounded-full`（L194 / L261），符合 M3 Pill 语义，但未绑定 `nsh-m3` shape token。
  - 尺寸与间距大量使用任意值：`h-[12px]`、`h-[1px]`、`gap-[6px]`、`px-[8px] py-[3px]`、`max-w-[68px]`、`max-w-[48px]`、`px-[10px] py-[4px]`、`paddingLeft/Right: 12/8`、`paddingTop/Bottom: 6`。
  - 排版手写 `text-[11px] leading-[14px/15px/16px]`、`font-semibold/bold/extrabold`，未复用 `nsh-m3` `labelSmall` 等 typography token。
- **控件复用度（偏低）**：
  - 仅从 `nsh` 导入 `{ Text, View }`，**零直接复用 `nsh-m3@0.3.3` UI 控件**。
  - L165–173 手写分割线（注释称 `VenireDivider`，实为双层 `View`）→ 建议复用 `nsh-m3` `Divider` 或公共 `VenireDivider`。
  - L187–215、L253–278 用 `<View role="button" onPress>` 手写溢出胶囊 → 建议复用 `nsh-m3` 按钮/Chip/Badge 能力以补齐 state-layer、focus ring、disabled 与最小触控热区。
  - 子项已复用 `VenireBubbleInlineEntry`（合理）。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

组件未接入 `nsh-i18n`，存在以下硬编码中文文案（`props.emptyLabel` 已支持外部注入）：

| 行号 | 当前文案 | 建议 `nsh-i18n` key | 参数 |
|---|---|---|---|
| L146 | `"空"` | `bubbles.sidebar.emptyShort` | — |
| L156 | `` `工作区气泡列表 (${n})，${state}` `` | `bubbles.sidebar.listA11y` | `count`, `state` |
| L156 | `"已展开"` / `"已收起"` | `bubbles.sidebar.stateExpanded` / `stateCollapsed` | — |
| L182 | `` `工作区气泡 (${n})` `` | `bubbles.sidebar.headerTitle` | `count` |
| L189 / L256 | `` `展开其余 ${n} 个工作区气泡` `` | `bubbles.sidebar.expandOverflowA11y` | `count` |
| L213 | `` `+${n} 展开` `` | `bubbles.sidebar.expandOverflowLabel` | `count` |
| L256 | `"切换气泡栏"` | `bubbles.sidebar.toggleBarA11y` | — |

注：L276 `> 99 ? "99+" : overflowCount` 与 `"•••"` 为通用符号/上限截断，可按需保留或抽离。

## 4. 最小单测缺口

建议补充以下最小单元测试（独立测试文件，不碰共享热点）：

1. `resolveSidebarBubbleMotionSpec`：校验 `bar→navWorkspace`、`item→microEffect` 映射，以及 `systemReducedMotion` / `explicitReducedMotion` 任一为 `true` 时返回 `isInstant: true`。
2. `resolveSidebarBubbleProgress`：校验 `isInstant` 或 `rawProgress === undefined` 时吸附 `targetState`；正常模式下 `-0.5`/`1.5` 被 clamp 到 `[0, 1]`。
3. 空列表分支：`items: []` 无 `emptyLabel` 返回 `null`；有 `emptyLabel` 时展开态显示 `emptyLabel`、收起态显示 `"空"`。
4. 溢出截断与胶囊：超过 `maxInline`（默认 3）仅渲染前 3 项；展开态显示 `+N 展开`；收起态显示 `+N` 且 `>99` 显示 `+99+`；无溢出但 `items.length > 1` 时收起态显示 `•••`。
5. 交互与回调：点击溢出胶囊触发 `onToggleExpandedBar`；点击子项透传 `onSelectWorkspace` / `onDismissWorkspace`。
6. 透明/主题态：`translucent={true}` 且 `barT < 0.5` 时容器为 `"transparent"`，胶囊走 `onSurface` alpha state-layer；`isDark` 切换正确驱动色阶。
