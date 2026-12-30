# V29-R147-HEL-UI-BUB-INLINE 只读审计报告

- **目标文件**：`nsh/packages/venire-ui/src/components/bubbles/VenireBubbleInlineEntry.tsx`（L1–291）
- **约束核验**：只读审计；未改源码/`vendor/`/`theme.json`/`venire-ui/src/index.ts`/`ledger/`/`done_queue.jsonl`

## 1. 硬编码色值与主题 token 建议
文件内无裸 `#hex`/`rgb()`，主体已走 `scheme()`（`getBubbleScheme(..., expressive().colors)`，L115–119）。剩余问题：
- **L176–177（translucent 魔法 alpha）**：`hexWithAlpha(s.onSurface, s.isDark ? 0.06 : 0.04)` 与 `hexWithAlpha(s.primary, s.isDark ? 0.22 : 0.14)`。建议收敛为语义容器/状态层 token，避免亮暗分支散落小数。
- **L190（borderColor）**：`t > 0.01 ? hexWithAlpha(s.primary, st.borderAlpha * t) : "transparent"`。与 L8 注释 `1px primary@0.35` 脱节，建议显式对齐 `resolveVenireInteractiveSurfaceState` 默认值或绑定 outline/primary token。
- **L145 / L178 / L208 / L212（插值阈值）**：硬编码 `0.01` 与 `0.5` 判定选中/字重/前景色，建议抽为常量。
- **L93–101（badgeColors）**：已正确复用 `primary/secondary/tertiary` 及对应 `on*` token。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度
- **已复用**：`expressive_motion`（`buildVenireTransitionStyle`、`configureVenireLayoutSpring`、`resolveM3MotionToken`、`resolveVenireMotionSpec`、`useVenireMotion`，L16–24），并导出 4 个纯函数 helper（L27–49）。
- **未直接复用 `nsh-m3@0.3.3` 控件**：主行、关闭按钮、角标均手写 `<View role="button">` + Tailwind 任意值（`w-[24px] h-[24px]`、`w-[44px] h-[44px]`、`max-w-[36px] px-[4px] py-[1px]`），未引入 M3 `IconButton` / `Badge` / shape token。
- **动效缺口**：
  - L166 & L242：键盘 `Enter`/`Space` 直调 `onSelect()`，绕过 `triggerSelect()`（L129–134），丢失 `configureVenireLayoutSpring("microEffect", ...)`。
  - L49：`resolveInlineBubbleTransitionStyle` 仅过渡 `background-color, border-radius, opacity`，遗漏 `height`（L171 `60↔62`）与 `border-color`（L187）；折叠态（L249）无过渡。
- **圆角与热区**：
  - L151：`radius: Math.round(30 - (30 - 12) * selT())` 与 L7 注释 `selected ? 12 : 999` 不一致（`height: 62` 时未到真全圆角），且 `pressedRadius: 12` 与选中态同值无按压区分。
  - L227：关闭按钮 `24x24` 低于 M3 推荐热区（建议补 hitSlop 或扩大至 `32–40px`/`48px`）。
- **无障碍与结构风险**：
  - L222–234：关闭按钮嵌套在主 `role="button"`（L158）内，存在焦点竞争与事件冒泡风险，建议拆平或显式 `stopPropagation`。
  - 缺少 `aria-disabled` / `aria-selected` / `tabIndex`。
- **代码组织**：L50–64 的 `import` 写在 `export function`（L27–49）之后，建议统一置顶。

## 3. 硬编码文案与 `nsh-i18n` key 建议
| 行号 | 当前硬编码 | 建议 key | 参数 |
| --- | --- | --- | --- |
| L159（展开态） | `` `切换到 ${item.displayTitle}` `` | `bubbles.inlineEntry.switchTo` | `{ title: item.displayTitle }` |
| L224（展开态关闭） | `` `关闭 ${item.displayTitle} 工作区` `` | `bubbles.inlineEntry.dismissWorkspace` | `{ title: item.displayTitle }` |
| L238（折叠态） | `` `切换到 ${item.displayTitle}` `` | `bubbles.inlineEntry.switchTo` | `{ title: item.displayTitle }` |

> 注：角标/副标题（`章/系/特` 等）由 `./types` 中 `resolveBubbleCornerBadge` / `resolveBubbleSubtitle` 产出，不在本文件直接硬编码，建议后续联动审计 `types.ts`。

## 4. 最小单测缺口
1. **纯函数**：`resolveInlineBubbleMotionSpec`（tier + reducedMotion）、`resolveInlineBubbleM3Token`、`resolveInlineBubbleProgress`（`isInstant`、`rawProgress` `<0`/`>1` 钳制）、`resolveInlineBubbleTransitionStyle`。
2. **形态切换**：`sidebarExpanded` 真/假渲染分支（`30px` 头像+标题/副标题+关闭 vs `44x44`+`38px` 头像+角标）；`subtitle`/`cornerBadge` 为空时不渲染。
3. **插值边界**：`selectionProgress` ∈ `{0, 0.5, 1}` 下 `height`、`radius`、字重、文字色与边框透明度。
4. **主题矩阵**：`translucent` × `isDark` 四象限填充色，以及 `state === "focus"` 边框覆盖。
5. **交互与键盘**：`disabled` 拦截点击/键盘；`Enter`/`Space` 触发 `onSelect`（补验 spring 一致性）；方向键触发 `onNavigate(-1 | 1)`；点击关闭触发 `onDismiss` 且不误触发 `onSelect`。
6. **无障碍/减动效**：`reducedMotion` / `systemReducedMotion` 为真时跳过 spring；i18n 接入后校验 `accessibilityLabel`。
