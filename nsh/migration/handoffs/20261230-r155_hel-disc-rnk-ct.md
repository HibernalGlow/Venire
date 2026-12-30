# V29-R155-HEL-DISC-RNK-CT · `PtiloShaftRankControls.tsx` 只读审计

- **审计目标**：`nsh/packages/venire-ui/src/components/discover/PtiloShaftRankControls.tsx`
- **日期**：2026-12-30（只读审计；未改源码、未触共享热点、未写 `done_queue.jsonl`）
- **组件清单**：`PtiloShaftRankMetricPill`、`PtiloShaftChannelTab`、`PtiloShaftChannelBar`、`PtiloShaftBentoHeader`、`PtiloShaftBentoChannelChip`、`PtiloShaftEmptyState`、`PtiloShaftErrorState`

## 1. 硬编码色值 / 字体与主题 token 建议

- **硬编码色值**：`PtiloShaftChannelTab` 选中态边框使用 `"rgba(0, 0, 0, 0)"`（建议改为 `"transparent"` 或复用 `nsh-m3` `FilterChip` 无边框样式）。
- **透明度派生色（`shaftHexAlpha`）**：
  - `PtiloShaftBentoHeader`「全部 N 榜」背景：`shaftHexAlpha(scheme().surface, 0.78)` → 建议改为 `surfaceContainerLowest` / `surfaceContainerLow` 或语义 pill token。
  - `PtiloShaftBentoChannelChip`「画师」角标背景：`shaftHexAlpha(scheme().primary, 0.16)` → 建议改为 `primaryContainer` / `secondaryContainer` 或 state layer token。
  - `PtiloShaftBentoChannelChip` 副标题色：`shaftHexAlpha(fg(), 0.72)` → 建议未高亮用 `onSurfaceVariant`，高亮用专用 muted/container token。
- **复用现状**：其余色值均通过 `props.scheme()`（`VenireDetailScheme`）读取。
- **跨平台隐患**：全局硬编码 `fontFamily: "PingFang SC"`（共 10+ 处），建议收敛到 `theme.json` / typography token 统一提供回退栈。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用度：0%**（仅 `import { Scroll, Text, View } from "nsh"`，未引入 `nsh-m3`）。
- **逐项替换建议**：
  - `PtiloShaftChannelTab`（手搓 `<View role="button">` + `borderRadius: 999` + opacity 按压态）→ `nsh-m3` `FilterChip`。
  - `PtiloShaftErrorState` 重试按钮（手搓 `secondaryContainer` 胶囊按钮）→ `nsh-m3` `Button`（`variant="tonal"`）。
  - `PtiloShaftBentoHeader`「全部 N 榜 →」按钮 → `nsh-m3` `Button`（`variant="text"` / `tonal`）或 `AssistChip`。
  - `PtiloShaftBentoChannelChip`（手搓 `borderRadius: 18` 卡片按钮）→ `nsh-m3` `Card` + M3E state layer / shape token。
  - `PtiloShaftRankMetricPill` 与「画师」角标 → 评估复用 `nsh-m3` `Badge` 或共享 Expressive Pill 原语。

## 3. 硬编码文案与 `nsh-i18n` key 建议

| 组件 | 位置 / 原文 | 建议 `nsh-i18n` key |
| --- | --- | --- |
| `PtiloShaftBentoHeader` | `"Shaft 精选榜单 · 画师 / 系列 / 专题"` | `discover.shaft.bento.title` |
| `PtiloShaftBentoHeader` | `` `全部 ${len} 榜` ``（a11y） | `discover.shaft.bento.openAllA11y` (`{count}`) |
| `PtiloShaftBentoHeader` | `` `全部 ${len} 榜 →` `` | `discover.shaft.bento.openAll` (`{count}`) |
| `PtiloShaftBentoChannelChip` | `"画师"` | `discover.shaft.bento.artistBadge` |
| `PtiloShaftErrorState` | `"加载 Shaft 榜单失败"` | `discover.shaft.error.title` |
| `PtiloShaftErrorState` | `"重试"`（a11y & 文本） | `common.retry`（或 `discover.shaft.error.retry`） |

- **关联外部硬编码**：`channel.shortLabel`、`channel.subtitle`、`shaftRankEmptyMessage(channel)` 位于 `./ptilo_shaft_rank_models`，需协同迁移至 `nsh-i18n`。

## 4. 最小单测缺口

1. `PtiloShaftRankMetricPill`：`highlighted` 真/假分支背景色与前景色切换及 `testID` 透传。
2. `PtiloShaftChannelTab`：`selected()` 切换时 `accessibilityState.selected`、背景/边框色切换，及 `onPress` 调用 `onSelect(channel)`。
3. `PtiloShaftChannelBar`：15 个 `PTILO_SHAFT_RANK_CHANNELS` 全量渲染数量及 `activeId()` 高亮联动。
4. `PtiloShaftBentoHeader`：动态榜单数量文案渲染与 `discover_shaft_ranks_open_all` 点击触发 `onOpenAll`。
5. `PtiloShaftBentoChannelChip`：`isShaftArtistHighlight` 为真渲染 `discover_shaft_chip_badge_<id>`，为假隐藏；点击触发 `onOpenChannel`。
6. `PtiloShaftEmptyState`：`shaftRankEmptyMessage` 文本透传与默认 `testID="ptilo_shaft_rank_empty"`。
7. `PtiloShaftErrorState`：`message()` 展示与 `ptilo_shaft_rank_retry` 点击触发 `onRetry`。

## 5. 约束与后续兜底

- 严格只读审计，未修改 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`。
- 测试/构建/提交由宿主机 AGY 兜底执行。
