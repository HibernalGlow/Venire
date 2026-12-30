# V29-R155-HEL-DISC-META 只读审计报告

- 目标文件：`nsh/packages/venire-ui/src/components/discover/ptilo_feed_card_metadata.tsx`（读取前 300 行覆盖全文件逻辑）
- 约束确认：仅只读审计并落盘本报告；未调用 `run_command`/`grep_search`/`list_dir`；未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`；测试/构建/提交由宿主机 AGY 兜底。

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：**0 处**（无 hex/rgb/命名色），颜色全部经 `useVenireExpressiveTheme()` 取用 M3 token（`onSurface`、`onSurfaceVariant`、`inverseSurface`/`inverseOnSurface`、`surfaceContainerHigh`、`primary`/`onPrimary`、`secondaryContainer`/`onSecondaryContainer`、`tertiaryContainer`/`onTertiaryContainer`、`error`/`onError`）。
- **暗遮罩/语义优化建议**：
  - `buildCardBookmarkCount` 未接收 `onDarkOverlay`，在深色遮罩上 `theme().colors.error` 对比度可能偏低；建议支持遮罩反色或独立语义 token。
  - `buildCardAuthor` 的已关注勾选 `✓` 在 `onDarkOverlay=true` 时仍固定使用 `theme().colors.primary`，建议改为 `inversePrimary` 或 `inverseOnSurface`。
  - 尺寸/圆角（非色值）存在魔法数：字号 `9.5/10/11/12.5`、圆角 `8/999`、间距 `1.5/2/3/4/5/6`，建议按需收口至排版/形状/间距 token。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用**：`Button`（`variant="text"|"filled"|"tonal"`、`size="extraSmall"`）、`Chip`（`variant="assist"`、`selected`）。
- **手写/可提升点**：
  - `buildCardBadges` 使用手写 `<View>`+`<Text>` 胶囊；可评估复用 `nsh-m3` 徽章原语，且 `key={label}` 在 `metaBadge` 与固定文案重名时存在 key 冲突风险，建议改用固定语义 key（`rank`/`gif`/`page`/`series`/`ai`/`r18`/`meta`）。
  - `buildCardTags` 中溢出计数 `+{extra}` 为手写胶囊；`isBlocked` 仅改变 `accessibilityLabel`，视觉态未区分屏蔽标签（建议补齐视觉区分或禁用态）。
  - `buildCardAuthor` 使用手写 `<View role="button">` + Unicode `✓`，`buildCardBookmarkCount` 使用 Unicode `♥`，建议后续替换为统一矢量图标以保证跨平台一致性。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 位置 | 当前硬编码文案 | 建议 `nsh-i18n` Key |
| --- | --- | --- |
| `buildCardAuthor` | `查看画师 ${authorName}` | `discover.card.openArtistA11y` |
| `buildCardQuickDownload` | `下载` | `discover.card.download` |
| `buildCardQuickDownload` | `快速下载作品` | `discover.card.quickDownloadA11y` |
| `buildCardTags` | `标签 ${tag}` / `屏蔽标签 ${tag}` | `discover.card.tagA11y` / `discover.card.blockedTagA11y` |
| `buildCardBadges` | `系列` | `discover.card.badgeSeries` |
| `buildMetaContent` | `已收藏` / `收藏` | `discover.card.bookmarked` / `discover.card.bookmark` |
| `buildMetaContent` | `取消收藏` / `收藏作品` | `discover.card.unbookmarkA11y` / `discover.card.bookmarkA11y` |

- 说明：`GIF`、`AI`、`R-18`、`#${rankBadge}`、`{n}P`、`+{extra}`、`#${tag}` 为通用缩写/模板，可按需参数化或保持原样。

## 4. 最小单测缺口

1. `buildCardTags`：`maxVisible` 截断与 `+{extra}` 计算、`isFav -> selected`、`isBlocked` 的 `accessibilityLabel`、`onSelectTag(tag)` 传参。
2. `buildCardBadges`：四个 `show*Badge` 默认开启与显式关闭、`pageCount <= 1` 隐藏、`activeCarouselPage` 从 0-based 渲染为 `i+1/NP`、`compact` 间距、`metaBadge` 展示与重名 key 边界。
3. `buildMetaContent`：`showQuickDownload && onQuickDownload` 联合门控、`showTags` 遇空数组不渲染、`bookmarked` 切换 `variant`/`label`/`accessibilityLabel` 及 `onToggleBookmark` 回调。
4. `buildCardBookmarkCount`：`formattedCount` 优先于 `String(count)`。
5. `buildCardAuthor`：`isFollowed` 控制 `✓` 显隐、缺省 `onOpenArtist` 点击不报错。
