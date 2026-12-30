# V29-R147-HEL-UI-CARD-TAG 只读审计：`PtiloTrendingTagCard.tsx`

- 目标文件：`nsh/packages/venire-ui/src/components/cards/PtiloTrendingTagCard.tsx`（共 242 行，全量已读）
- 约束确认：仅只读审计与落盘本报告；未改动源码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`App.tsx` 及 `done_queue.jsonl`。

## 1. 硬编码色值与主题 token 建议

| 位置 | 硬编码值 | 建议替换 |
| --- | --- | --- |
| L52-57 `ACCENT_FALLBACKS` | `blue: ["#3186FF", "#5CC8FF"]`、`red: ["#FF443B", "#FF5E99"]`、`yellow: ["#FFCA00", "#FFC4F0"]`、`green: ["#00B853", "#6CD4FF"]` | 抽离至 Energy / M3 主题语义渐变 token（由 `useVenireExpressiveTheme()` 或统一 palette 提供），避免深浅色对比度失真 |
| L190-192 `boxShadow` | 深色 `rgba(0, 0, 0, 0.30*p)` / 浅色 `rgba(15, 23, 42, 0.12*p)` | 改用 `theme().colors.shadow` 叠加透明度或 `nsh-m3` elevation token，解耦外部 `isDark` prop |
| L220 / L231 文本色 | 已使用 `theme().colors.onSurface` / `theme().colors.onSurfaceVariant` | 保持 |

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- **动效（部分复用，存在缺陷）**
  - 已复用：`useVenireMotion()`、`configureVenireLayoutSpring`、`PTILO_CARD_NSH_SPRINGS.fastSpatial` 及 `PtiloCardMotion` 四件套。
  - 缺陷：`internalPressed`（L104）仅在 `onMouseLeave` 重置为 `false`（L156），未绑定按压事件置 `true`，`pressScale: 0.985` 实际死代码。
  - 缺陷：`onMouseEnter`（L150）调用 `pressSpec()` 而非 `hoverSpec()`，状态语义错位。
  - 缺口：`transitionProperty`（L170）未覆盖 `boxShadow`；`transitionTimingFunction` 固定为 `fastSpatial`，未随 `reducedMotion` / 低阶 tier 显式退化。
- **圆角（硬编码）**
  - 容器与主图 `borderRadius: 14`（L180/201/209）、次图 `borderRadius: 12`（L201），已配 `borderCurve: "continuous"`。
  - 建议：对齐 `nsh-m3 0.3.3` Expressive shape token（或集中导出卡片圆角常量），消除魔法数字。
- **控件复用度（低）**
  - 手写 `<View role="button">`（L144），未复用 `nsh-m3` 卡片/交互容器（如 state-layer / focus-visible 反馈）。
  - 列表 `items.map(...)`（L198）缺少显式 `key`。

## 3. 硬编码文案与 `nsh-i18n` key

- 组件内**无**硬编码自然语言 UI 文案（`zh` / `jp` 均由 `props` 传入）。
- 待优化点：
  - L147 `accessibilityLabel={`${props.zh} ${props.jp}`}` 直接拼接，任一字段为空会产生多余空格；建议改为 `[props.zh, props.jp].filter(Boolean).join(" ")` 或接入 `nsh-i18n` 模板 key（如 `ptilo.trendingTag.a11yLabel`）。
  - `zh` / `jp` 字段命名强绑定中日双语，后续扩展多语言可考虑别名或语义化字段（`title` / `subtitle`）。

## 4. 最小单测缺口

1. **预览分支**：`previews` 长度为 `0`（`Canvas` 渐变兜底）、`1`（单图 `radius 14`）、`2`、`>=3`（截断至 3 张，`flex: 2/1/1`，`radius: 14/12/12`）。
2. **Accent 分支**：默认 `"blue"` 及 `"red"` / `"yellow"` / `"green"` 渐变色映射。
3. **动效与无障碍**：`reducedMotion={() => true}` 及各 `motionTier` 下 `transitionProperty` 退化为 `"opacity"`；`hoverProgress` / `enterProgress` + `cardIndex` stagger 输出；`onPress` 触发与 `accessibilityLabel` 空字段边界。
4. **暗/亮阴影**：`isDark()` 在 `true` / `false` 下 hover `boxShadow` 色值分支。
5. **Bug 回归**：补充按压态（`pressScale: 0.985`）断言，待补齐按压事件绑定后转绿。
