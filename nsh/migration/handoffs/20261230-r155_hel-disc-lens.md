# V29-R155-HEL-DISC-LENS — `ptilo_artwork_magnifier_lens.tsx` 只读审计

- 范围：`nsh/packages/venire-ui/src/components/discover/ptilo_artwork_magnifier_lens.tsx`（全文件 <=300 行）
- 约束核验：未修改源码 / `vendor/` / `theme.json` / `venire-ui/src/index.ts` / `ledger/` / `done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：**0 处**。组件内所有颜色均通过 `useVenireExpressiveTheme()` 的 `theme().colors.*` 动态读取（`surfaceContainer`、`surfaceContainerHighest`、`onSurface`、`onSurfaceVariant`、`primary`/`onPrimary`、`inverseSurface`/`inverseOnSurface`、`secondaryContainer`/`onSecondaryContainer`、`tertiaryContainer`/`onTertiaryContainer`、`error`/`onError`）。
- **Token 收敛建议**：
  - `LensBadgeProps` 的 `backgroundColor`/`foregroundColor` 为开放 `string`，建议收窄为语义 variant 枚举，避免调用方传入硬编码色值。
  - 魔数圆角（`18`/`8`/`7`）与字号（`10.5`/`11`/`11.5`/`12`/`13.5`）建议映射到 `theme().shape` 与 M3 typography token（`labelSmall`/`bodySmall`/`titleSmall`）。
  - 图片顶部角标在浅色/复杂封面上缺少 `scrim` 兜底，可评估叠加低透明度对比背板。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用**：`Card`（`variant="elevated"`）、`Button`（`filled`/`tonal`/`text`，`size="extraSmall"`）、`Chip`（`variant="assist"`，`selected={isFav}`）。
- **未复用 / 手写缺口**：
  - `Tree__LensBadge_build`：手写 `View + Text` 徽章，建议沉淀或复用统一 M3/Venire Badge 原语。
  - `Tree__LensMetricChip_build`：手写 `View + Text` 指标胶囊，与同组件标签区的 `Chip` 不一致，建议统一。
  - 图片区与画师名点击态：使用 `View role="button" onPress={...}`，缺少 M3 state-layer / pressed 反馈。
  - `Card` 显式覆写了 `borderRadius: 18`、`padding: 0`、`backgroundColor`，部分绕过默认 Expressive token。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 位置 | 当前硬编码文案 | 建议 key |
| --- | --- | --- |
| 图片容器 a11y | ``打开作品详情 ${art.title}`` | `discover.magnifier.open_detail_a11y` |
| 画师容器 a11y | ``查看画师 ${art.artistName}`` | `discover.magnifier.open_artist_a11y` |
| 留存按钮 label | `已留存` / `留存` | `discover.magnifier.kept` / `discover.magnifier.keep` |
| 留存按钮 a11y | `取消本地留存` / `本地留存` | `discover.magnifier.unkeep_a11y` / `discover.magnifier.keep_a11y` |
| 下载按钮 label / a11y | `下载` / `快速下载作品` | `discover.magnifier.download` / `discover.magnifier.quick_download_a11y` |
| 收藏按钮 label | `已收藏` / `收藏` | `discover.magnifier.bookmarked` / `discover.magnifier.bookmark` |
| 收藏按钮 a11y | `取消收藏` / `收藏作品` | `discover.magnifier.unbookmark_a11y` / `discover.magnifier.bookmark_a11y` |
| 浏览量指标 | ``浏览 ${formatShortCount(art.totalViews)}`` | `discover.magnifier.views_count` |
| 标签 Chip a11y | ``已屏蔽标签 ${tag}`` / ``搜索标签 ${tag}`` | `discover.magnifier.blocked_tag_a11y` / `discover.magnifier.search_tag_a11y` |

> 符号/格式类（`#rank`、`{n}P`、`GIF`、`AI`、`R-18`、`♥ {n}`、`{w}×{h}`、`+{n}`）保持通用格式；`formatShortCount` 单位 `k`/`M` 可按 locale 约定保留。

## 4. 最小单测缺口

1. **纯函数**：`formatShortCount`（`<1000` / `1k` / `1.5k` / `12k` / `1M`）、`formatDate`（ISO 截断前 10 位 / 非 ISO / 空串）、`cleanCaption`（`<br/>` 与 HTML 标签剥离、空白折叠）。
2. **比例与尺寸 clamp**：`imageHeight` 在宽图、竖图、`width/height <= 0` 时均收敛至 `[176, 320]`（默认 `lensWidth=280`）。
3. **标签状态与截断**：超过 7 条仅渲染前 7 条并显示 `+extraTagCount`；`favoriteTags` 触发 `selected`；`blockedTags` 仅改了 a11y 文案而无视觉区分（建议确认设计意图）。
4. **角标互斥与空图**：`isAnimatedGif` 优先于 `mediaTypeLabel`；`totalPages <= 1` 不显示页数角标；`thumbnailUrl` 缺失时不渲染 `Image`；`rankBadge`/`isAi`/`isR18`/`metaBadge` 独立显隐。
5. **交互与可选回调**：未传 `onToggleKeep`/`onQuickDownload` 时隐藏对应按钮；点击图片/画师/收藏/留存/下载/标签分别触发正确回调与参数。

## 后续交接

- 宿主机 AGY 兜底：补充上述单测并接入 `nsh-i18n` 与 Badge/Chip 收敛；如需视觉改版，先评估 `blockedTags` 视觉态与顶部角标 `scrim`。
