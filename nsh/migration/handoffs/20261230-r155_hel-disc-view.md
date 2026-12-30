# R155 HEL-DISC-VIEW 只读审计：`ptilo_discover_view.tsx`

- **目标文件**：`nsh/packages/venire-ui/src/components/discover/ptilo_discover_view.tsx`（只读审阅前 300+ 行，全文件已覆盖）
- **约束核对**：未修改源码，未碰 `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 1. 硬编码色值与主题 Token 建议

- **硬编码色值**：**0 处**（无 hex / rgb / hsl / 命名色）。
- **已接入 Token**：`useVenireExpressiveTheme()` 的 `onSurface`、`secondaryContainer`、`onSecondaryContainer`；`Shape` 的 `containerColor="primaryContainer"`。
- **改进建议**：
  - 排版与圆角：`fontSize: 20` / `fontWeight: "800"`（标题）、`fontSize: 12`（横幅）、`borderRadius: 12` 建议收敛至 `nsh-m3` typography / shape token。
  - 间距与尺寸：`paddingHorizontal: 14|16|20`、`paddingVertical: 14`、`rowGap: 12`、`columnGap: 6|8|10`、`width: 124`（标签卡）建议对齐统一 layout token。
  - 取值风格：`Shape` 字符串 `"primaryContainer"` 与 `theme().colors.*` 混用，建议统一 role token 约定。

## 2. `nsh-m3 0.3.3` Expressive 复用度

- **已复用**：
  - `Shape`：`shape="sunny" size={28} containerColor="primaryContainer"`（标题装饰）。
  - `Button`：顶部操作栏 3 按钮（搜索 `tonal`、定制 `filled`/`text` 动态切换、刷新 `text`），统一 `size="extraSmall"`。
- **待提升**：
  - 编辑模式横幅（`secondaryContainer` 提示条）仍为原生 `View` + `Text`，未复用 `nsh-m3` 语义提示/卡片原语。
  - `hotTags` 与 `pixivision` 列表容器使用 `View` + `flexDirection: "row"` + `overflow: "hidden"`，窄屏下存在截断风险，建议改用可横向滚动容器或 `nsh-m3` Carousel。
  - 下游子组件（`Discover*Bento`、`SectionCard`、`HotTagClusterCard`、`SpotlightArticleCard`）需单独审计其 `nsh-m3` 复用度。

## 3. 硬编码文案与 `nsh-i18n` Key 建议

全文件共 **20+ 处**硬编码中文文案/无障碍标签，建议收敛至 `ptilo.discover.*`：

| 位置 | 当前硬编码 | 建议 `nsh-i18n` key |
|---|---|---|
| 标题行 | `"发现"` | `ptilo.discover.title` |
| `hotTags` 区块 | `"趋势标签"` / `` `${n} 个热门标签` `` / `"探索"` | `ptilo.discover.section.hotTags.{title,subtitle,action}` |
| `hottest` 区块 | `"当前最热"` / `` `实时热度 · ${n} 件` `` / `"完整榜单"` | `ptilo.discover.section.hottest.{title,subtitle,action}` |
| `monthly` 区块 | `"本月收藏精选"` / `` `月度佳作 · ${n} 件` `` / `"月榜"` | `ptilo.discover.section.monthly.{title,subtitle,action}` |
| `latest` 区块 | `"最新投稿"` / `` `全站实时 · ${n} 件` `` / `"查看全部"` | `ptilo.discover.section.latest.{title,subtitle,action}` |
| `pixivision` 区块 | `"Pixivision 特辑"` / `` `${n} 篇精选特辑` `` | `ptilo.discover.section.spotlight.{title,subtitle}` |
| 顶部按钮 | `"搜索"` / `"完成"` / `"定制"` / `"刷新"` | `ptilo.discover.action.{search,done,customize,refresh}` |
| 顶部无障碍 | `"打开搜索"` / `"定制发现页小组件布局"` / `"刷新发现页货架"` | `ptilo.discover.a11y.{openSearch,customizeLayout,refreshShelf}` |
| 编辑模式横幅 | `"编辑模式：可调整发现页货架与展示顺序"` | `ptilo.discover.banner.reordering` |

## 4. 最小单测缺口

1. **子频道路由**：`subChannel` 空值渲染货架首页（`ptilo_discover_page`）；非空渲染子频道视图，`onBack` 触发 `onOpenSubChannel(null)`；`onOpenDetail` 优先 `onOpenSubDetail` 并回退 `onOpenDetail`。
2. **条件与空态**：`spotlightArticles` 为空/缺省时隐藏 `pixivision`；未传 `onOpenSearch`/`onToggleReorder`/`onRefresh` 时隐藏对应按钮。
3. **编辑模式**：`isReordering=true` 时定制按钮切为 `filled` + `"完成"` 且展示提示横幅。
4. **复合回调**：`monthly` 的 `onActionTap`/`onOpenFull` 同时触发 `onSelectRankingPeriod("month")` 与 `onOpenSubChannel("ranking")`；`hotTags` 点击传回 `tag.tag`。
5. **响应断点**：`availableWidth` 为 `599` / `600` / `1024` 时 `paddingHorizontal` 分别为 `14` / `16` / `20`。
6. **`testID` 缺口**：已有 `ptilo_discover_page`、`ptilo_discover_search_button`、`ptilo_discover_reorder_btn`；建议补刷新按钮与编辑横幅 `testID`。
