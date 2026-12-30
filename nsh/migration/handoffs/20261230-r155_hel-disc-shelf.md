# R155 只读审计：Ptilo Discover Shelf List

- 目标：`nsh/packages/venire-ui/src/components/discover/ptilo_discover_shelf_list.tsx`
- 约束：`AGENTS.md`（`App.tsx` <=600、不动 `vendor/`、不碰共享热点 `theme.json`/`venire-ui/src/index.ts`/`ledger/`、不写 `done_queue.jsonl`）

## 1. 硬编码色值与主题 Token 建议
- **遮罩硬编码**：`Tree__DiscoverArtworkHeroTile_build` 底部标题条 `backgroundColor: "rgba(0,0,0,0.56)"`，建议改为 `theme().colors.scrim` 配合 opacity `0.56`（或 Expressive overlay token）。
- **深色模式对比度风险**：同遮罩层 `title`/`subtitle` 使用 `theme().colors.inverseOnSurface`，深色主题下 `inverseOnSurface` 为深色文字，叠于 `rgba(0,0,0,0.56)` 黑底将不可读；建议改用固定配对的高对比前景色（如 scrim 配套 on-scrim token）或避免反色字叠黑底。
- **前景背景未成对**：`Tree__DiscoverLatestPulseStrip_build` 左侧按钮文字用 `theme().colors.onTertiaryContainer`，但父容器未设置 `tertiaryContainer` 背景，跨种子色主题下需核验对比度。
- **已合规项**：骨架屏与占位卡均已复用 `surfaceContainerHighest`、`surfaceContainerLow`、`outlineVariant`；徽章已走 `primary`/`secondary`/`tertiary` 容器色对。

## 2. `nsh-m3 0.3.3` Expressive 复用度
- **已复用**：`Button`（`variant="tonal" size="extraSmall"`，3 处）、`Card`（`variant="outlined"`，1 处）、`Shape`（`cookie12Sided` / `softBurst` / `flower`，3 处）。
- **可升级/缺失项**：
  - `Tree__RankPill_build`：手写 `View + Text + borderRadius: 999`，建议评估复用 `nsh-m3` `Badge`/`Chip` 或统一 pill primitive。
  - `Tree__DiscoverArtworkHeroTile_build` / `LatestPulseStrip` 左侧按钮：使用 `View role="button"`，缺少 M3E ripple/state layer、按压反馈与焦点态，建议改用交互容器/可按压 `Card`。
  - 骨架屏（`HottestSkeleton` / `MonthlySkeleton`）：纯静态色块无 shimmer/pulse 动效，建议抽离复用骨架组件。
  - 横向列表容器：`Tree__DiscoverHorizontalShelfList_build` 为 `View` + `overflow: "hidden"`，非可滚动容器，超出宽度卡片被裁切无法横滑。
  - 圆角与排版：硬编码 `borderRadius`（`18/20/22/26/999`）、`fontSize`（`10–26`）、`fontWeight`（`"800"/"900"`），建议映射至 M3E shape/type scale token。
  - 回调透传缺口：Bento 组件降级调用 `HorizontalShelfList` 时未透传 `bookmarkedIds` / `onToggleBookmark` / `onOpenArtist`。

## 3. 硬编码文案与 `nsh-i18n` Key 建议
文件未接入 `nsh-i18n`，以下文案与无障碍标签均硬编码简体中文：

| 文案 / 模板 | 建议 `nsh-i18n` key |
| --- | --- |
| `打开精选作品 ${title}` | `discover.shelf.heroTile.a11yOpen` |
| `刷新重试` / `刷新并重试加载货架` | `discover.shelf.empty.retry` / `discover.shelf.empty.retryA11y` |
| `当前最热` / `#1 当前最热` | `discover.shelf.hottest.title` / `discover.shelf.hottest.rank1Label` |
| `暂无当前最热作品` / `请检查网络连接或账号状态后重试` | `discover.shelf.hottest.emptyMessage` / `discover.shelf.hottest.emptyHint` |
| `热榜 ${count}+` / `查看完整热榜` | `discover.shelf.hottest.viewAll` / `discover.shelf.hottest.viewAllA11y` |
| `查看全部最新投稿` / `最新投稿 →` / `暂无最新作品` | `discover.shelf.latest.viewAllA11y` / `discover.shelf.latest.label` / `discover.shelf.latest.emptyMessage` |
| `本月收藏精选` / `加载中…` / `${count} 佳作` | `discover.shelf.monthly.title` / `common.loading` / `discover.shelf.monthly.countLabel` |
| `查看本月收藏精选` | `discover.shelf.monthly.viewAllA11y` |
| `暂无本月收藏精选` / `刷新后将同步月榜佳作` | `discover.shelf.monthly.emptyMessage` / `discover.shelf.monthly.emptyHint` |

## 4. 最小单测缺口
1. **`HottestHeroBento`**：`items=[] && loading=true` 渲染骨架；`items=[] && !loading` 渲染占位卡并触发 `onRetry`；`1–2` 项降级横向列表；`>=3` 项渲染 `#1/#2/#3` 与 `热榜 N+`（`onOpenDetail`/`onOpenFull`）。
2. **`MonthlyCuratedBento`**：空+加载态显示骨架与 `加载中…`；空+非加载态点击右上按钮触发 `onRetry`；`1–2` 项降级列表；`>=3` 项渲染 `♥ bookmarkCount` 徽章与 `onOpenFull`。
3. **`LatestPulseStrip`**：空态显示 `暂无最新作品`；非空态显示正确计数，点击左侧触发 `onOpenFull`。
4. **`DiscoverArtworkHeroTile`**：无 `thumbnailUrl` 时不渲染 `Image`；`rankLabel`/`subtitle` 可选渲染；点击触发 `onPress`。
5. **`DiscoverHorizontalShelfList`**：空数组返回 `null`；`bookmarkedIds` 正确映射收藏状态与卡片回调。

## 5. 交接说明
- 本轮为只读审计，未修改任何源码/共享热点/`vendor/`/`done_queue.jsonl`；测试、构建与提交由宿主机 AGY 兜底。
