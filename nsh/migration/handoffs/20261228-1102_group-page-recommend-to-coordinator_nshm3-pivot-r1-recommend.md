---
id: 20261228-1102_group-page-recommend-to-coordinator_nshm3-pivot-r1-recommend
from: group-page-recommend
to: coordinator
task: NSH-14 (V28-NSHM3-PIVOT-R1-RECOMMEND)
type: handoff
status: open
created: 2026-12-28 11:02
---

## 摘要

已停止新增/扩写手搓通用 M3 基础组件，保留现有 `PtiloRecommendPage.tsx` 与 R1/R2 验证证据（未丢弃、未提交）。已通过 `docs.rs/crate/nsh-m3/latest` 核实 **`nsh-m3 0.3.3`** 真实导出 API 与安装方式，并完成「首页推荐（recommend）」页的 `nsh-m3` 迁移映射与最小适配方案。

## 已核实的 `nsh-m3 0.3.3` 兼容性与接入现状

- **依赖兼容**：`nsh-core ^0.11.1`、`nsh-base ^0.11.1`、`material-colors ^0.5`、`md-icons ^0.4`（匹配本仓 `nsh 0.11.1`）。
- **接入方式**：在应用目录执行 `nsh add nsh-m3`（写入 `nsh.json` `"dependencies"` 与 `nsh.lock`），再执行 `nsh check` 自动生成 `.nsh/types/nsh-m3.d.ts`，TSX 直接 `import { ... } from "nsh-m3"`。
- **本地状态**：当前仓库 `nsh/*/Cargo.toml` 与 `~/.cargo/registry/src/` **均尚未引入/缓存 `nsh-m3`**（阻塞点：需 coordinator 统一执行 `nsh add nsh-m3` 并验证锁文件后，页面才能正式切换导入）。

## `PtiloRecommendPage.tsx` → `nsh-m3` 组件映射

### 可直接由 `nsh-m3` 替换 / 包裹 / 复用（停止手搓）

| 当前手搓实现 | 对应 `nsh-m3 0.3.3` 导出 | 说明 |
| --- | --- | --- |
| `getSagePalette()` 硬编码色表 | `ThemeProvider` + `M3` (`seed="#6A8C55"`, `scheme="expressive"` 或 `tonalSpot`) | 由动态色彩与双主题统一驱动 |
| `drawPolygonBadge()` / `drawClover4Leaf()` | `Shape`（35 种 M3E 变形多边形，含 `cookie7Sided`、`clover4Leaf`、`flower`、`softBurst`） | 替换排行榜徽章与标题四叶草手绘 Canvas |
| `drawSimpleIcon()` / `MiniHeart()` | `Icon`（Material Symbols `outlined` / `rounded` / `sharp`） | 替换手绘 SVG/Canvas 通用图标 |
| `ConnectedActionButton` 簇 | `ButtonGroup` + `ButtonGroupItem` / `IconButton`（toggle + narrow/default/wide） | 替换顶栏连通操作按钮组 |
| 顶栏分段标签（推荐内容 / 热门标签） | `Tabs` + `Tab`（或 `ButtonGroup` 连通分段） | 替换手搓 pill 标签切换 |
| 画框信息密度 / 筛选 / 媒体透镜标签 | `Chip` + `Menu` / `MenuItem` / `MenuDivider` | 替换手搓圆角胶囊与展开条 |
| 「今日排行榜」横向滚动条 | `Carousel` + `CarouselItem`（原生 mask-clip + fling snap） | 替换手搓 `<Scroll horizontal>` |
| 排行榜容器 / 历史抽屉 / 密度弹层容器 | `Card` / `BottomSheet`（移动）/ `SideSheet` 或 `Menu`（桌面） | 替换手搓圆角卡片容器 |
| 「加载更多推荐作品」分页按钮 | `Button`（`variant="tonal"`）+ `LoadingIndicator` | 替换手搓分页按钮与加载态 |
| 角标（`1/NP`、`AI`、`R-18`） | `Badge`（外层叠加轻量领域样式） | 统一角标层级 |

### 需保留的 Venire / Ptilo 领域特有逻辑

1. **多列自适应瀑布流 (`PtiloMasonryGrid`)**：最短列贪心分桶、`computePtiloAspectRatio` 横图阻尼算法、以及与 `freyaSharedStore.cardGridSpacingDp()` / `cardCornerRadiusDp()` 的联动。
2. **多页侧露画框卡片 (`RecommendArtworkCard`)**：`1/NP` 右侧二页侧露预览条、三段式暗渐变遮罩（overlay）、`overlay / below / minimal` 三种画框信息密度切换、画师关注状态胶囊与珊瑚红收藏数。
3. **推荐批次历史拼贴卡 (`HistoryBatchCard`)**：3 图不规则拼贴预览、批次 ID/页数/完成态业务结构。
4. **单一真源数据与状态**：`freyaSharedStore`（`~/.freya/`）与 `ptiloBackend`（`recommendation_history.feed` / `ranking.feed` / `search.trending_tags` / `bookmark.add`）。
5. **Venire 双主题切换 (`EnergyUI` vs `calm_m3e`)**：`VenireEnergyOverlapBadge` 等 1+1=3 光学徽章仅在 `energy` 主题下叠加。

## 精确缺失 / 不兼容点与最小适配层方案

1. **缺多列瀑布流容器**：`nsh-m3` 提供 `List` / `Card` / `Carousel`，不含 `SliverMasonryGrid` 等价组件 → **保留现有 `PtiloMasonryGrid.tsx` 作为薄布局层**，卡片壳与控件复用 `nsh-m3`。
2. **缺领域专属多页侧露媒体卡**：**不另造设计系统**，以 `nsh-m3` `Card` + `Badge` + `Icon` 组合封装薄层 `RecommendArtworkCard`。
3. **本地 `nsh-m3` 尚未安装**：需 coordinator 先执行 `nsh add nsh-m3`（或验证 Cargo lockfile），随后 `group-page-recommend` 可立即把上述通用控件替换为 `import from "nsh-m3"`。

## 写域核对

- 本轮仅追加本 handoff 文件：`nsh/migration/handoffs/20261228-1102_group-page-recommend-to-coordinator_nshm3-pivot-r1-recommend.md`。
- 保留已有 `PtiloRecommendPage.tsx` 与 R1/R2 证据；未修改 `vendor/`、`flutter/`、`nsh/workbench/App.tsx`、生成文件、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，未执行 `git commit`。
