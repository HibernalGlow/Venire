# V29-R155-HEL-DISC-RNK-AD 只读审计：`PtiloShaftRankCardsAdapter.tsx`

- **目标文件**：`nsh/packages/venire-ui/src/components/discover/PtiloShaftRankCardsAdapter.tsx`
- **审计范围**：3 个导出组件（`PtiloShaftTrendingArtistRankCard` / `PtiloShaftArtistRankCardAdapter` / `PtiloShaftSeriesRankCardAdapter`），未改源码与共享热点（`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`）。

## 1. 硬编码色值与主题 Token 建议

| 位置 | 当前硬编码 | 建议 Token |
| --- | --- | --- |
| `PtiloShaftArtistRankCardAdapter` 预览图收藏角标底色 | `"rgba(0, 0, 0, 0.62)"` | `shaftHexAlpha(props.scheme().scrim, 0.62)` 或主题 `scrimOverlay` |
| `PtiloShaftArtistRankCardAdapter` 预览图收藏角标文字 | `"#FFFFFF"` | 主题前景 token（如 `onScrim` / 高对比度 `onPrimary`） |
| 全文件 8 处 `<Text>` | `fontFamily: "PingFang SC"` | 收敛至主题 typography token（避免跨平台字体写死） |
| 卡片 / 预览 / 作者按钮圆角 | `22` / `20` / `14` / `8` / `999` | 对齐 M3 Expressive shape scale（`extraLarge`/`large`/`medium`/`small`/`full`） |

> 其余主色值已走 `props.scheme()`（`surfaceContainerLow`、`outlineVariant`、`primary`/`primaryContainer`/`onPrimaryContainer`、`secondaryContainer`/`onSecondaryContainer`、`tertiaryContainer`/`onTertiaryContainer`、`onSurface`/`onSurfaceVariant`）。`art().fallbackColor` 来自数据模型，建议确保其来源为调色板 token。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **当前复用度**：**低（0 直接导入）**。文件仅从 `"nsh"` 导入 `{ Image, Scroll, Text, View }`，复用内部组件 `PtiloShaftRankBadge`、`PtiloShaftRankMetricPill`、`ShaftDiscoverIcon`。
- **可升级/收敛点**：
  1. 3 张卡片外层均手写 `View` + `role="button"` + `borderRadius: 20/22` + `surfaceContainerLow` + `outlineVariant` 边框，交互态仅靠 `hoverStyle.opacity: 0.95` / `activeStyle.opacity: 0.88` 模拟；建议复用 `nsh-m3 0.3.3` 的 `Card`（outlined / filled）与标准 state layer。
  2. 预览图卡片 `shaft_artist_preview_${art().id}` 缺少 `hoverStyle` / `activeStyle` 与焦点态反馈，可统一接入 `nsh-m3` 按压/涟漪原语。
  3. 字体字重（`16/24/800`、`12/16/700`、`10/14/700`）与圆角建议对接 `nsh-m3` Expressive typography / shape token。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

| 组件 | 硬编码文案 | 建议 `nsh-i18n` Key |
| --- | --- | --- |
| `TrendingArtist` | `` `+${count} 关注` `` | `discover.shaft.rank.trendingFollows` (`+{count} 关注`) |
| `ArtistRank` | `` `均赞 ${count}` `` | `discover.shaft.rank.avgBookmarks` (`均赞 {count}`) |
| `ArtistRank` | `` `总收藏 ${count}` `` | `discover.shaft.rank.totalBookmarks` (`总收藏 {count}`) |
| `ArtistRank` | `` `${workCount} 作` `` | `discover.shaft.rank.workCount` (`{count} 作`) |
| `ArtistRank` | `` `画师作品预览 ${id}` ``（a11y） | `discover.shaft.rank.previewWorkA11y` (`画师作品预览 {id}`) |
| `ArtistRank` | `` `♥ ${count}` ``（角标） | `discover.shaft.rank.bookmarkCount`（建议图标化或补 a11y） |
| `SeriesRank` | `` `${workCount} 话` `` | `discover.shaft.rank.episodeCount` (`{count} 话`) |
| `SeriesRank` | `"小说系列"` / `"漫画系列"` | `discover.shaft.rank.seriesNovel` / `discover.shaft.rank.seriesManga` |

> 附：`shaftArtistDisplayName` 的 `ID <userId>` 回退文案位于 `ptilo_shaft_rank_models.ts`，接入 i18n 时需同步排查。

## 4. 最小单测缺口

1. **`PtiloShaftTrendingArtistRankCard`**：
   - 空 `name` 回退 `ID <userId>`；空 `account` 隐藏 `@account`；空 `avatarUrl` 渲染 `person_rounded`。
   - 点击触发 `onOpenArtist("artist:<userId>", item.name)`；`followCount` 紧凑格式化。
2. **`PtiloShaftArtistRankCardAdapter`**：
   - `sortMode()` 在 `"total"` / `"avg"` 切换时 metric pill 文案同步切换。
   - `workCount === 0` 隐藏 `N 作`；`previewWorks` > 6 时截断为 6 项；空数组不渲染 `Scroll`；`bookmarkCount === 0` 隐藏角标。
   - 点击 header 触发 `onOpenArtist`，点击预览图触发 `onOpenDetail(art)`。
3. **`PtiloShaftSeriesRankCardAdapter`**：
   - `coverWork != null` 时点卡片触发 `onOpenDetail(coverWork)`；否则 `userId > 0` 回退 `onOpenArtist`；二者皆空安全无操作。
   - 点击 `shaft_series_author_${seriesId}` 在 `userId > 0` 时触发 `onOpenArtist`。
   - `type === "novel"` 与非 `"novel"` 分别渲染对应图标与 `"小说系列"` / `"漫画系列"`。

## 5. 后续建议（供宿主机 AGY 兜底）

- 由宿主机补齐上述最小单测并执行类型检查/单测；若要替换色值/文案，优先抽离 `nsh-i18n` key 与 `scrim`/`onScrim` token，再评估是否以 `nsh-m3` `Card` 统一包裹。
