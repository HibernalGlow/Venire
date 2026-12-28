---
id: 20261228-1058_group-page-discover-to-coordinator_v28-nshm3-pivot-r1-discover
from: group-page-discover
to: coordinator
task: V28-NSHM3-PIVOT-R1-DISCOVER
type: handoff
status: open
created: 2026-12-28 10:58
---

## 摘要

已完成 `PtiloDiscoverPage.tsx` 对 `nsh-m3 0.3.3`（官方 docs.rs README 已核实）的架构映射盘点。停止新增/扩写手搓通用 M3 基础组件；保留已有 `PtiloDiscoverPage.tsx`、`group_page_discover/` harness 及 Turn 2 接入的 `nsh/workbench/App.tsx` 改动（未回退、未继续编辑、未提交）。

## 实测与验收证据

- **本地依赖核对**：
  - `/Users/glow/.cargo/registry/src/*/*nsh-m3*` 不存在，本地尚未拉取 `nsh-m3`。
  - `nsh/workbench/nsh.json` 当前仅声明 `venire-ptilo-native`、`venire-wulfperl-native`、`venire-skwir-native`，尚未引入 `nsh-m3`。
- **`nsh-m3 0.3.3` 官方导出核实**（来源：`https://docs.rs/crate/nsh-m3/latest`，2026-12-28）：
  - 依赖：`nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`（与本仓 `nsh 0.11.1` 对齐）。
  - 接入方式：`nsh add nsh-m3`（写入 `nsh.json` `"dependencies"` 与 `nsh.lock`，`nsh check` 生成 `.nsh/types/nsh-m3.d.ts`）。
  - `ThemeProvider` 支持 `seed`、`scheme`（`tonalSpot` / `vibrant` / `expressive` / `neutral` / `monochrome` / `fidelity` / `content`）、contrast tuning、`ThemeReveal`、`brandFont` / `plainFont` 与 `M3` theme API。
  - 注意：`https://github.com/H2Sxxa/nsh-m3` 直读失败，暂无法核对单个组件的完整 TypeScript `.d.ts` prop 签名，需接入锁文件并执行 `nsh check` 后确认。

## 组件映射与保留清单（`PtiloDiscoverPage.tsx`）

### 1. 可由 `nsh-m3` 替换 / 包裹 / 复用

| 现有实现（`PtiloDiscoverPage.tsx`） | 目标 `nsh-m3` 组件 | 说明 |
| --- | --- | --- |
| `getPalette(dark)`（硬编码 hex 覆盖 `VENIRE_EXPRESSIVE_SURFACES`） | `ThemeProvider` + `M3` theme API（+ `ThemeReveal`） | 以 `ptiloSage`（`#5D7A44`）或 Energy seed 注入动态色盘；仅保留业务语义色（如 teal pulse、monthly olive）通过主题角色或最小语义 token 映射。 |
| `ScallopedBadge`（Canvas 2D 波浪徽章） | `Shape`（35 种 M3E 变形形状）+ `Icon` / `Badge` | 替换手搓波浪/星形 Canvas 路径与内嵌字标容器。 |
| `DiscoverActionCluster`（手搓连接圆角图标按钮组） | `ButtonGroup` + `ButtonGroupItem` + `IconButton`（toggle + narrow/default/wide） | 替换手搓 `leftCap`/`rightCap` 圆角与 `gap: 2` 逻辑。 |
| `WidgetEditHeader`（编辑态卡片头 + 跨度胶囊） | `Card` / `Chip` + `Icon` | 用 `Chip` 承载 `2×2` / `2×1` / `4×1` 跨度标签，用 `nsh-m3` `Icon` 替换通用图标。 |
| `DiscoverSubChannelView` 频道切换 / 媒体筛选 / 排行周期 | `Tabs` / `Tab` 或 `ButtonGroup` + `Chip` | 替换手搓圆角 pill 列表与激活态配色。 |
| `DiscoverShaftRankBoardView` 频道筛选条与返回/头部 | `AppBar`（或 `IconButton`）+ `Chip` + `Card` / `Badge` | 复用标准导航栏与排名角标容器。 |
| 通用 `VenireGlyph`（`back` / `search` / `refresh` / `settings` / `more` / `check` / `heart` / `bookmark` / `play` / `clock` 等） | `Icon`（Material Symbols：`outlined` / `rounded` / `sharp`） | 通用图标切至 `nsh-m3` `Icon`（由 `md-icons ^0.4` 提供）。 |
| 横向货架基础滚动与卡片外壳（`DiscoverHotTagsShelf` / `DiscoverPixivisionShelf`） | `Card`（可选评估 `Carousel` / `CarouselItem`） | 若视觉比例与 Flutter `tab-discover.png` 一致再切换至 `Carousel`，否则保留 `Scroll` + `Card`。 |

### 2. 需保留的领域特有逻辑

- `PTILO_DISCOVER_CHANNELS`、`PTILO_DISCOVER_RANKING_PERIODS`、`PTILO_SHAFT_RANK_CHANNELS` 枚举与常量（对齐 Dart 真源）。
- `DiscoverArtworkHeroTile`（封面图 + 角落叠加徽章 + 底部暗渐层标题/画师）。
- `DiscoverHottestHeroBento`（左 `#1` 大图 + 右 `#2/#3` 堆叠 + `热榜 30+` 入口的 6:4 Bento 布局）。
- `DiscoverHotTagsShelf`（3 图拼贴标签卡、双语 `zh`/`jp` 标签结构）。
- `DiscoverLatestPulseStrip`（teal 脉搏条、`7P`/`AI` 角标、首字头像、收藏心形切换）。
- `DiscoverMonthlyCuratedBento`（olive 月度精选 Bento 与收藏数徽章）。
- `DiscoverPixivisionShelf`（首卡宽幅 + 次卡窄幅的专题文章结构）。
- `DiscoverShaftRanksBento`（10 个 Shaft 榜单入口与画师榜高亮逻辑）。
- `DiscoverSubChannelView` 响应式 2/4 列网格及 `subChannel` / `rankingPeriod` / `mediaLens` 状态流。
- `DiscoverShaftRankBoardView` 画师榜单预览卡及作品封面条。

### 3. 缺失 / 待核实兼容点与最小适配方案

- **精确 `.d.ts` prop 签名尚未在本地验证**：因为 `nsh-m3` 尚未加入 `nsh.json` 且 GitHub 页面在沙箱外直读失败，目前无法确认 `ButtonGroup`、`Shape`（是否支持任意 `lobes` 数值或固定 35 枚举名）、`Icon` 枚举名称及 `Carousel` 是否支持不等宽首卡（`360px` vs `196px`）。
- **最小适配方案**：
  - 由 `coordinator` 统一在 `nsh/workbench/nsh.json` 与 `nsh.lock` 引入 `nsh-m3 = 0.3.3` 并跑 `nsh check` 生成 `.nsh/types/nsh-m3.d.ts`。
  - 在 `nsh/workbench/pages/PtiloDiscoverPage.tsx` 仅做薄适配：`ScallopedBadge` 映射到 `Shape` 的最接近 M3E 预设形状；Venire 双主题（`calm_m3e` / `energy`）由上层 `ThemeProvider` 提供，页面内部只保留少量与 Dart 对齐的业务语义容器色（如 teal pulse、monthly olive）。
  - 保留 `DiscoverPixivisionShelf` 的不等宽 `Scroll` + `Card` 布局，避免硬塞进等比例 `Carousel` 破坏基线。

## 涉及改动文件

- 新增交接：`nsh/migration/handoffs/20261228-1058_group-page-discover-to-coordinator_v28-nshm3-pivot-r1-discover.md`
- 保留未改动（既有未提交产物）：`nsh/workbench/pages/PtiloDiscoverPage.tsx`、`nsh/workbench/App.tsx`、`nsh/migration/screenshots/group_page_discover/`

## 需要对方处理的事项 / 共享文件变更单

- [ ] **coordinator**：在确认 `nsh.lock` 兼容性后，统一执行 `nsh add nsh-m3`（锁定 `0.3.3`）并生成 `.nsh/types/nsh-m3.d.ts`，供各页面组正式替换手搓通用 M3 组件。
- [ ] **coordinator**：确认 Venire 双主题（`calm_m3e` `ptiloSage` / `energy`）在根部 `ThemeProvider` 的 `seed` / `scheme` 与自定义字体（`brandFont` / `plainFont`）配置规范，以及是否通过 `nsh-m3` `M3` theme API 导出语义容器色。
- [ ] **验证阻塞（继承自上一轮）**：沙箱内 macOS GUI XPC 不可用、`paseo` 权限受限、`zeron tool call` 缺 `ZERON_RUN_FILE`/`ZERON_MCP_URL`，本页仍维持 `PARTIAL`（待真实宿主终端跑通截图与 4 联图对比）。
