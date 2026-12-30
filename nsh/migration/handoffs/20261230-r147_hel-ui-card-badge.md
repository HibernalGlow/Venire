# V29-R147-HEL-UI-CARD-BADGE 只读审计

- 目标文件：`nsh/packages/venire-ui/src/components/cards/PtiloArtworkBadgeRow.tsx`（共 185 行，已全量只读审阅）
- 约束核验：未修改业务代码、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- `parseHexRgba` L40 兜底色硬编码 `rgba(35, 38, 44, ${alpha.toFixed(2)})`：建议改为复用 `theme().colors.scrim` 或统一的 M3E alpha 工具函数，避免非主题色泄露。
- 透明度字面量散落：`scrim` alpha `0.72`（L133, GIF）、`0.62`（L141, 页数）、`secondaryContainer` alpha `0.94`（L174, `metaBadge`）。建议收拢到组件局部常量或语义化 badge overlay token，并在浅色/高亮缩略图下核验 `inverseOnSurface` 与 `scrim` 的对比度。
- 死代码 / 冗余 Prop：`isDark: () => boolean`（L27）在组件内从未读取（语义色已由 `useVenireExpressiveTheme()` 提供），建议后续重构标记 `@deprecated` 或移除以减少误导。
- `rankBadge`（`primary`/`onPrimary`）、`hasSeries`（`secondaryContainer`/`onSecondaryContainer`）、`AI`（`tertiaryContainer`/`onTertiaryContainer`）、`R-18`（`error`/`onError`）已正确接入主题 token。

## 2. `nsh-m3 0.3.3` Expressive 动效 / 圆角 / 控件复用度

- 控件复用度：**低**。未引入 `nsh-m3 0.3.3` 控件；`CornerBadge` 为手写 `View + Text`，`GifPlayGlyph` 为手写 `Canvas` 三角形绘制（L44–61）。建议优先评估复用 `nsh-m3` 的 Badge/Chip 或统一 SVG/图标原语，保留 `Canvas` 仅作像素对齐兜底。
- 圆角与排版：硬编码 `borderRadius: 8`、`borderCurve: "continuous"`、`paddingHorizontal: 6`、`paddingVertical: 2`、`fontSize: 10.5`、`fontWeight: "700"`、`lineHeight: 12.5`、`columnGap: props.compact ? 3 : 4`、`rowGap: 3`。建议迁移至 M3E shape/type token（如 `shape.small` 与 `labelSmall` 映射）及统一 spacing 比例。
- Expressive 动效：**缺失**。无徽章显隐、轮播 `activePage` 切换时的 spring/fade 过渡动画；如需 1:1 保持静态角标可注明原因，若交互切换频繁建议接入 `nsh-m3` motion token。
- 响应式风险：L105 `pageLabel()` 及 `CornerBadge` 内 `props.background()`/`props.foreground()` 直接在 JSX 渲染期求值（非函数式 style/text 槽），在 theme 动态切换或 `activePage` 变更时依赖父级重渲染。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 行号 | 当前硬编码 | 类型 | 建议 `nsh-i18n` Key |
| --- | --- | --- | --- |
| L148 | `"系列"` | 中文界面文案（必迁） | `card.badge.series` |
| L106 | `` `${active}/${pageCount}P` `` / `` `${pageCount}P` `` | 英文单位后缀 `P` | `card.badge.pageProgress` / `card.badge.pageCount` |
| L131 | `"GIF"` | 通用格式缩写（可选/无障碍） | `card.badge.gif` |
| L156 | `"AI"` | 通用标识（可选/无障碍） | `card.badge.ai` |
| L164 | `"R-18"` | 分级标识（建议统一引用） | `card.badge.r18` |
| L122 | `` `#${props.rankBadge}` `` | 排名格式（可选无障碍文案） | `card.badge.rankA11y` |

## 4. 最小单测缺口

1. **渲染优先级顺序**：全量开启时严格校验 `#N` -> `GIF` -> `NP`/`active/NP` -> `系列` -> `AI` -> `R-18` -> `metaBadge`。
2. **页数边界与开关**：`pageCount <= 1` 隐藏；`showMultiImageBadge: false` 隐藏；`activePage` 越界（`-1`、`99`）钳位到 `[1, pageCount]`；`useCarousel` 切换 `active/countP` 与 `countP`。
3. **显隐开关边界**：`isAi: true` 且 `showAiBadge: false` 隐藏 `AI`；`rankBadge: 0` 因 `!== undefined` 仍渲染 `#0`；`metaBadge: ""` 不渲染。
4. **`parseHexRgba` 容错**：3 位简写 hex（`#abc`）、6 位 hex（`#112233`）、非法字符串走 fallback 及 `alpha.toFixed(2)` 输出格式。
5. **布局与主题**：`compact` 切换 `columnGap`（`3` vs `4`）；`VenireExpressiveThemeProvider` 切换亮/暗配色时各徽章 `background`/`foreground` 正确更新。

## 5. 下一步建议（供宿主机 AGY 执行）

- 本轮为只读审计；后续若实施修复，建议拆分为：i18n 接入（`系列` + `P` 后缀）-> 移除未使用的 `isDark` prop & 收拢 `scrim` alpha 常量 -> 补充上述最小单测。
- 构建/测试/提交由宿主机 AGY 兜底执行。
