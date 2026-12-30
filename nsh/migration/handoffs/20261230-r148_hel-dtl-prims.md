# R148-HEL-DTL-PRIMS 只读审计：`DetailLaneBPrimitives.tsx`

- **范围**：`nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`（只读审计；未改源码，未写 `done_queue.jsonl`，未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`）
- **基线日期**：2026-12-30（依据 `AGENTS.md` 约束：`App.tsx` 448 行 `<=600`，测试/构建/提交由宿主机 AGY 兜底）

## 1. 硬编码色值与主题 Token 建议

- **色值结论**：未检出 hex（`#...`）或 `rgb/rgba` 硬编码色值，背景/前景/边框均已走 `props.scheme()`（`VenireDetailScheme`）与 `resolveDetailBentoStyle("standard", props.scheme(), rad)`。
- **待收敛视觉常量**：
  - `LaneBStatusNotice` 按钮边框使用 `"transparent"`（`isError() ? scheme().error : "transparent"`），可保持无边框分支或统一走无色语义。
  - `LaneBGlyph` `book` 分支（`filled` 且无 `props.spineColor`）：使用 `globalCompositeOperation = "destination-out"` 与 `globalAlpha = 0.22`，建议调用侧显式传 `spineColor` 绑定语义色 token。
  - `LaneBGlyph` `spinner` 分支：`globalAlpha = 0.25` 轨道透明度，可抽为常量或 `detail_tokens` token。
  - 排版/圆角/间距字面量（字号 `11/12/14`、圆角 `12/16/20/999`、内边距 `12/14`）当前内联，后续可按需收口至 `detail_tokens.ts`。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用度**：**低（0% 直接引入 `nsh-m3`）**；文件仅依赖 `nsh`（`Canvas` / `Text` / `View`）与 `./detail_tokens`。
- **可评估迁移/复用点**：
  - `LaneBGlyph`（15 种 `Canvas` 手绘图标）：`spinner` 可评估复用 `nsh-m3` 圆形进度指示器。
  - `LaneBStatusNotice` 内置关闭/重试按钮（手写 `View role="button"`）：可评估复用 `nsh-m3` `IconButton` / `Button` 以补齐交互态反馈与触控热区（当前关闭按钮仅 `24x24`，低于常见无障碍最小点击目标）。
  - `LaneBMiniPill` / `LaneBSectionHeader` 计数角标：圆角 `999` 胶囊，可评估对齐 M3 Badge/Chip 语义。
  - `LaneBShapedBox`：目前仅矩形 `fallbackRadius ?? 12` 占位，后续可对接 M3 Expressive Shape。
  - `LaneBBentoSurface`：已复用 `resolveDetailBentoStyle("standard", ...)`，保持现状。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 硬编码文案 / 模板 | 出现位置 | 建议 `nsh-i18n` key |
| --- | --- | --- |
| `"关闭"` | `LaneBStatusNotice`、`formatLaneBDismissA11yLabel` | `detail.common.dismiss` |
| `"重试"` | `LaneBStatusNotice`、`formatLaneBRetryA11yLabel`、`LaneBFailedPagePlaceholder` | `detail.common.retry` |
| `` `${cleanAction}：${cleanTitle}` `` | `formatLaneBRetryA11yLabel` / `formatLaneBDismissA11yLabel` | `detail.a11y.actionWithContext`（参数 `{action, title}`，避免英文 locale 输出全角冒号） |
| `` `第 ${safeIndex() + 1} / ${safeTotal()} 页加载失败` `` | `LaneBFailedPagePlaceholder` | `detail.page.loadFailedIndexed`（参数 `{index, total}`） |
| `"图片加载失败"` | `LaneBFailedPagePlaceholder` | `detail.page.loadFailed` |
| `"请检查网络后重试"` | `LaneBFailedPagePlaceholder` | `detail.page.retryHint` |

## 4. 最小单测缺口

- **`formatLaneBRetryA11yLabel` / `formatLaneBDismissA11yLabel`**：空/空白/`null` 标题、空白 `actionLabel` 默认回退（`"重试"`/`"关闭"`）与 trim 拼接。
- **`LaneBFailedPagePlaceholder`**：`totalPages <= 0` 钳制为 1、`pageIndex` 越界（负值/超界）、单页 vs 多页标题、默认 `testID`（`detail-failed-page-N`）、未传 `onRetry` 时隐藏重试按钮。
- **`LaneBStatusNotice`**：`tone="neutral" | "error"` 配色与默认 glyph（`openBook` vs `refresh`）、空 `message` 不渲染、`onAction`/`onDismiss` 回调与 a11y label 透传。
- **`LaneBMiniPill` / `LaneBSectionHeader`**：`highlighted` 样式分支、`countText === null` 隐藏角标、`trailing` 缺失不占右侧间距。
- **`LaneBGlyph` / `LaneBShapedBox` / `LaneBBentoSurface`**：15 种 glyph name 绘制不抛错、`book` 的 `filled` + `spineColor` 分支、默认尺寸/圆角/padding 回退。
