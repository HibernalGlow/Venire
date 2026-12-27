# Group C (`discover`) 交接记录

状态：**PARTIAL**（独立适配器、隔离测试与双主题/桌面+移动截图已通过；未修改共享出口、`emit.dart`、`.gen.tsx`、宿主、`shaft_rank_cards/*` 或图片详情调用链，尚未接通主工作台与全量生成门禁）。

## 1. 源与目标路径

### 源（只读）
- `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_models.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_cards.dart`
- `vendor/ptilo/flutter/lib/features/discover/ptilo_shaft_rank_view.dart`
- `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftRankBadge.gen.tsx`（复用生成产物，未修改）
- `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftTrendingArtistCard.tsx`（只读审计）
- `nsh/packages/venire-ui/src/components/shaft_rank_cards/PtiloShaftMetricPill.tsx`（只读审计）
- `nsh/migration/screenshots/flutter_latest/ptilo/desktop/shaft-{trendingArtist,artistTotal,series}.png`
- `nsh/migration/screenshots/flutter_latest/ptilo/mobile/shaft-trendingArtist.png`

### 新增独立适配器（`nsh/packages/venire-ui/src/components/discover/`）
- `ptilo_shaft_rank_models.ts` — 15 频道、10 精选频道、`shaftArtistKey`、`formatShaftCompactCount`、空态文案、标题/显示名回退与类型。
- `ShaftDiscoverIcon.tsx` — Canvas 图标适配器（含修复后的 `cloud_off_rounded`）。
- `PtiloShaftRankControls.tsx` — `PtiloShaftRankMetricPill`、`PtiloShaftChannelTab`、`PtiloShaftChannelBar`、`PtiloShaftBentoHeader`、`PtiloShaftBentoChannelChip`、`PtiloShaftEmptyState`、`PtiloShaftErrorState`。
- `PtiloShaftRankCardsAdapter.tsx` — `PtiloShaftTrendingArtistRankCard`、`PtiloShaftArtistRankCardAdapter`、`PtiloShaftSeriesRankCardAdapter`（均直接复用 `../shaft_rank_cards/PtiloShaftRankBadge.gen`）。

### 隔离测试与规则产物（`nsh/migration/ptilo_ast/lanes/C/`）
- `nsh.json`, `tsconfig.json`, `theme.json -> ../../../../theme.json`
- `App.tsx`, `LaneC.test.tsx`
- `BaselineAuditApp.tsx`, `BaselineAudit.test.tsx`（记录只读共享卡既有缺口）
- `capture.tsx`, `capture_runner.tsx`, `capture.sh`
- `screenshots/nsh-{desktop-dark,desktop-light,desktop-cards-dark,desktop-states-dark,desktop-states-light,mobile-dark,mobile-light}.png`
- `samples.json`, `shaft_rank_rules.md`, `HANDOFF.md`

## 2. 可复现命令

```sh
cd nsh/migration/ptilo_ast/lanes/C
nsh check --offline
nsh build --offline
nsh test --offline
./capture.sh
```

## 3. 测试与实测结果

- `nsh check --offline`：**0 type errors**
- `nsh build --offline`：**成功**（65.5 KB JS / 157.5 KB bytecode）
- `nsh test --offline`：**10 / 10 passed, 0 failed**
  1. `BaselineAudit.test.tsx`（1/1）：固化只读共享 `PtiloShaftTrendingArtistCard.tsx` 实测缺口：空 `account` 渲染 `"@"`、空 `name` 渲染 `""` 而非 `"ID 42"`、头像缺省渲染首字母而非人物图标。
  2. `LaneC.test.tsx`（9/9）：
     - 纯模型函数（15 频道、10 精选、`artist:980326355`、`109`/`1.2k`/`12.3万`/`123万`）
     - 已生成 `PtiloShaftRankBadge.gen.tsx` 前三名（`#4a3200ff`/`#28303dff`/`#472509ff`）、`#4`/`#9`/`#10` 默认分支与浅深双主题响应式切换、尺寸 `>= 32x28`
     - 15 个榜单标签单选切换、Bento `全部 15 榜 →` 回调与 `画师` 角标显隐
     - `PtiloShaftTrendingArtistRankCard`：`onOpenArtist("artist:980326355", "misaka")` 单次触发、空 `name`→`"ID 42"`、空 `account` 隐藏 `@`
     - `PtiloShaftArtistRankCardAdapter`：`total`/`avg` 切换、`workCount===0` 隐藏 `作`、预览上限 6 张、画师头/预览图回调
     - `PtiloShaftSeriesRankCardAdapter`：`系列 #77` 回退、漫画/小说标签、作者点击不冒泡到 `onOpenDetail`、`userId=0` 不触发画师跳转、`coverWork` 优先走 `onOpenDetail`
     - 全部 4 种空态文案与错误态（`加载 Shaft 榜单失败` + 错误文本 + `重试` 单次回调）
     - 浅深双主题颜色响应更新
     - 390px 窄屏卡片与指标胶囊不溢出回归
- `./capture.sh`（无头 macOS 后台截图）：**1 / 1 passed**（7 张 PNG 均已人工目视核对）

## 4. 分别计数（结构 / 行为 / 视觉）

- **结构（C 组 31 文件）**：
  - `ptilo_shaft_rank_cards.dart` 109 节点：主生成器既有 `implemented: 2`（`PtiloShaftRankBadge`）、`structural: 32`、`unresolved: 75`。本轮通过独立适配器覆盖其中 5 个类/辅助组件（`_MetricPill`, `PtiloShaftTrendingArtistCard`, `PtiloShaftArtistRankCard`, `PtiloShaftSeriesRankCard`, `PtiloDiscoverShaftRanksBento` 头部与芯片），待主负责人注册规则后重生成才会从 `unresolved` 转 `implemented`。
  - `ptilo_shaft_rank_view.dart` 146 节点：既有 `structural: 45`、`unresolved: 101`。本轮独立适配器覆盖榜单标签条（15 `FilterChip`）、4 个空态与错误态。
- **行为**：10 / 10 自动化断言通过（含 1 条只读共享卡缺口取证 + 9 条新适配器与生成徽章验证）。
- **视觉**：7 / 7 无头截图人工核对通过（`desktop-dark`/`desktop-light`/`desktop-cards-dark`/`desktop-states-dark`/`desktop-states-light`/`mobile-dark`/`mobile-light`）。
  - 本轮修复 2 个实测视觉/布局缺陷：
    1. 窄屏下徽章/头像/指标胶囊缺 `flexShrink: 0` 且卡片缺 `overflow: "hidden"` 导致胶囊溢出右边框 → 已修复并加 390px 回归断言。
    2. `ShaftDiscoverIcon` 中 `cloud_off_rounded` 弧线方向错误 → 已修正为闭合云朵+斜线路径并复拍确认。
  - 剩余视觉差异：
    - 离线测试使用占位色块/图标替代真实远程头像与封面图；
    - `collections_bookmark_rounded` / `menu_book_rounded` 为简化对开书本线条，未完整复刻 Material 堆叠书签路径；
    - 未包含父级 `PtiloShaftRankView` 的 `ConnectedButtonGroup` 次级筛选行、返回/刷新按钮及底部导航栏。

## 5. Rust RPC 调用链核实（未改 Rust，仅记录）

`vendor/ptilo/rust/crates/ptilo-engine/src/service/shaft_discover.rs` 已存在纯 Rust 实现，经 `service.rs:101` 前缀分发：
- `shaft_discover.discover`
- `shaft_discover.artists` (`sort`, `limit`, `cursor`, `forceRefresh`)
- `shaft_discover.trending_artists` (`window`, `limit`, `cursor`, `forceRefresh`)
- `shaft_discover.series` (`type`, `limit`, `cursor`, `forceRefresh`)
- `shaft_discover.works` (`channel`, `workType`, `limit`, `window`, `screen`, `year`, `month`, `tag`, `query`, `cursor`, `forceRefresh`)
- `shaft_discover.years` / `shaft_discover.months` / `shaft_discover.tags`

本轮未接通真实 `dispatchJson` 调用的原因：Lane C 禁止修改宿主/原生扩展/公共出口且验收禁止连接真实远程地址（`DEFAULT_SHAFT_DISCOVER_BASE_URL`）。后续需主负责人将 `shaft_discover.*` 绑定到工作台原生扩展并提供离线 fixture 或 mock transport 后再接通。

## 6. 未接线父节点与排除边界

- 未接线父节点：
  - `ptilo_discover_view.dart#L232` → `PtiloShaftRankView`（`ptilo_discover_view.gen.tsx:20`）
  - `ptilo_discover_view.dart#L757` → `PtiloDiscoverShaftRanksBento`（`ptilo_discover_view.gen.tsx:180`）
  - `ptilo_shaft_rank_view.dart` 中 `_openEraPicker`、`_openTagPicker`、`_buildFilterRow`、`_buildBodySliver`（`PtiloSliverMasonryGrid` → `PtiloOverlayArtworkCard` 涉及共享卡片与图片详情入口，保持只读）。
- 只读跳过（未改动）：
  - 图片详情页完整调用链、`detail/`、`cards/`、`ptilo_cards.tsx`、`ptilo_feed_cards.dart`、`ptilo_feed_card_metadata.dart`、`shaft_rank_cards/*`、`*.gen.tsx`、公共 `index.ts`、生成器与宿主文件。
