# `~/.freya/` 默认设置映射清单（`NSH-13`）

> 所有 Flutter-to-NSH 迁移组件、基线采集与 Showcase 渲染统一以 `~/.freya/` 中的**脱敏非敏感默认设置**为准，单一代码真源为 `nsh/packages/venire-ui/src/tokens/freya_defaults.ts`。

## 1. 安全排除清单（严禁读取或提交）
- `~/.freya/projects/ptilo/config/sync-credentials.properties`
- `~/.freya/projects/ptilo/config/x-session.v1.json`
- `~/.freya/projects/ptilo/config/x-session-migration.v1`
- `~/.freya/projects/ptilo/x_browser_profile.json`
- `~/.freya/projects/rossi/config/secrets.json`
- `ptilo_settings_kv` 中任何包含 `token / cookie / secret / password / auth / key / session / cred / email / account / user_id / proxy / url / host / endpoint / webdav / s3 / r2` 的键。

## 2. 已映射来源与键域
| NSH 字段域 | 本地来源 | 核心默认值 |
| :--- | :--- | :--- |
| `appearance` | `ptilo_rust.db` (`ptilo_settings_kv`: `appearance.*`) | `themePackId=material_3_expressive` (`calm_m3e`), `appTheme=dark`, `shapeFixedHeroPreset=CLOVER_4_LEAF`, `shapeMorphEnabled=true`, `refreshStyle=expressiveMorph`, `transparentTitleBar=true` |
| `navigation` | `ptilo_rust.db` (`navigation.*`) | `sideRailStyle=FLOATING_ISLAND`, `sidebarExpanded=false`, `floatingStageStyle=sidebar`, `searchInBubble=true`, `dockTabOrder=[recommend,discover,following,search,me,settings]` |
| `topBar` | `ptilo_rust.db` (`navigation.topBarCustomization`) | `mergeHeaderRows=true`, `showSearchBox=true`, `tabDisplayMode=compact`, `visiblePageActions=[layout,quickReview,r18]`, `visibleTopBarActions=[bubble,customize,settings]` |
| `detail` | `ptilo_rust.db` (`cards.detail*`, `detail.*`) | `presentationStyle=floating_center`, `sidebarPinned=true`, `sidebarSide=right`, `sidebarWidthDp=444`, `moduleOrder=[identity,tags,comments,artistMore,related,stats]` |
| `cards` | `ptilo_rust.db` (`cards.*`) | `feedLayoutMode=masonry`, `cardCornerRadiusDp=8`, `cardGridSpacingDp=12`, `cardMinWidthDp=210`, `cardInfoStyle=overlay`, `cardTagDisplayMode=FAVORITES_ONLY`, `cardShowAiBadge=true` |
| `search` | `ptilo_rust.db` (`search.*`) | `aiMode=ALL`, `r18Mode=ALL`, `minBookmarks=300`, `searchSortType=POPULAR_DESC`, `sort=date_desc`, `workType=illust_ugoira` |
| `download` | `ptilo_rust.db` (`download.*`) | `concurrent=3`, `createIllustSubfolder=true`, `pathTemplate={source}/{artist}/{id}_{title}_p{page}.{ext}`, `saveWhileReading={coomer:true,kemono:false,telegram:true,x:true}` |
| `quickReview` | `ptilo_rust.db` (`quickReview.*`) | `presentation=masonry`, `dial_bottom_right`, `buttonSize=52`, `radius=92`, `longPressDelayMs=140` |
| `comicReader` | `config/comic-reader-v3/preferences.json` | `readingMode=Paged`, `pageDirection=LTR`, `fitMode=FitScreen`, `flipAnim=Slide`, `preloadAhead=2`, `doubleTapZoomLevel=2.5` |
| `novelReader` | `config/novel-reader-v1/preferences.json` | `mode=scroll`, `font=serif`, `fontSize=18`, `lineHeight=1.6`, `paragraphSpacing=0.6`, `theme=night`, `fullscreen=true` |
| `localRanking` | `ptilo_rust.db` (`ui.localRankingPresets`) | `carouselCount=3`, `layout=masonry` |

## 3. 各组后续接入要求
- 新迁移的多站点与页面任务（`NSH-15`..`NSH-31`）必须从 `FREYA_PTILO_DEFAULTS` 读取默认布局、卡片、搜索与阅读器配置，并在交接单注明依据字段域。
- 若 `~/.freya/` 中 `gesture_commands.json` 需迁移手势绑定，请仅映射 `enabled / showLiveHud / activationPreset / engineConfig` 四个非敏感键。
