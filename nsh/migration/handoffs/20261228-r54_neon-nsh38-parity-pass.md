# [V28-NEON-NSH38-PARITY-PASS-R54] 5 个 Ptilo 核心页面视觉一致性精修与双端三主题验证报告

- **任务卡**: `NSH-38` — `[视觉对照] 信息流与瀑布流细节对照还原及四联图截图对比` (`ordinal: 38000`, `dependencies: []`)
- **状态**: `PARTIAL`（**严守规范：当前双端像素匹配率 `Match(<=12)` 为 `11.8%–46.1%`，低于 `>=95%` 门槛，未标为 `VERIFIED`**）
- **轮次与独立产物目录**: `nsh/migration/screenshots/r54_neon_nsh38_parity_pass/`（未覆盖任何并行组目录）
- **基线来源**: `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/tab-{recommend,discover,following,library,me}.png`（Desktop `1920×1209` / Mobile `585×1209`）

---

## 1. 源码精修清单（严格遵守认领边界）

排查并清除了 5 个 Ptilo 页面及相关模块中的硬编码旧绿（`VENIRE_EXPRESSIVE_SURFACES` 静态直读、`DISCOVER_CATEGORY_SEEDS`、`FOLLOWING_M3_COLORS`、静态 `getMeScheme`、绿调蒙层 `rgba(17,20,14,...)` / `rgba(10,13,9,...)` / `rgba(28,71,72,...)`），全部切换为 `VenireExpressiveThemeProvider` + `useVenireExpressiveTheme()` 动态语义色：

1. `nsh/workbench/pages/PtiloRecommendPage.tsx`
   - `heartCoral` 改用 `colors.error`，`badgeDarkBg` 改用 `colors.surfaceContainerHigh`。
   - 移除硬编码 `TAG_SEED_COLORS`，改为 `resolveTagSeedColor(family, palette)` 动态取语义色。
   - 替换绿调暗色 scrim（`rgba(10, 13, 9, ...)`、`rgba(17, 21, 16, 0.22)`）为中性 `rgba(0, 0, 0, ...)`。
2. `nsh/workbench/pages/PtiloDiscoverPage.tsx`
   - 移除 `VENIRE_EXPRESSIVE_SURFACES` 导入与 `DISCOVER_CATEGORY_SEEDS` 常量，新增 `useDiscoverSemanticPalette()` 从 `useVenireExpressiveTheme()` 动态派生所有表面与 Bento 容器色，并拆分 `PtiloDiscoverPageInner` + `PtiloDiscoverPage`。
   - 统一 `VenireExpressiveThemeProvider` 为 `scheme="tonalSpot"`，在 `theme().isEnergy` 下为 `最新投稿`/`本月收藏` 卡片启用纯中性灰防蓝染保护（`c.surfaceContainer` / `c.onSurface`）。
   - 替换硬编码 AI 徽章 `rgba(28,71,72,0.88)` 与本月收藏胶囊 `rgba(17,20,14,0.72)` 为语义色 `p().tealCardBg` / `p().surfaceHigh` + `p().onSurface`。
3. `nsh/workbench/pages/PtiloFollowingPage.tsx`
   - 移除 `VENIRE_EXPRESSIVE_SURFACES` 与 `FOLLOWING_M3_COLORS`，新增 `useFollowingPalette()` 动态派生语义色，拆分 `PtiloFollowingPageInner` + `PtiloFollowingPage`。
   - `FollowingArtworkCard` 边框改用 `theme().colors.outlineVariant`，底部 scrim 改为中性 `rgba(0,0,0,0.78/0.72)`；`FollowingStreamBentoCard` 文本改为 `theme().colors.onSurface` / `onSurfaceVariant`。
4. `nsh/workbench/pages/PtiloLibraryPage.tsx` & `nsh/workbench/pages/ptilo_library_page_fixtures.tsx`
   - 新增 `themePreset` / `customSeedColor` / `amoledBlack` props 与 `resolveThemeSeedConfig?()` 桥接，拆分 `PtiloLibraryPageInner` + `PtiloLibraryPage`（`<VenireExpressiveThemeProvider scheme="tonalSpot">`）。
   - `ptilo_library_page_fixtures.tsx` Keep 徽章、画师胶囊与 scrim 全部迁移至 `useVenireExpressiveTheme().colors`。
5. `nsh/workbench/pages/PtiloMePage.tsx` & `nsh/workbench/pages/ptilo_me_page_parts.tsx`
   - 移除静态 `getMeScheme` 与 `extraColors={toM3ColorOverrides(...)}`；新增 `meSchemeFromResolvedColors(colors, isDark)`，将 `MeQuickActionTile`、`MeDirectEntryTile` 与 `PtiloMePageInner` 全部迁移到 `useVenireExpressiveTheme()` 动态语义色。
6. `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`（最小兼容补充）
   - 在 `VenireResolvedColors` 中补充 `inverseOnSurface` 与 `scrim` 只读字段，兼容并行任务在 `PtiloRecommendPage`/`PtiloFollowingPage`/`PtiloArtworkBadgeRow`/`PtiloOverlayArtworkCard` 中对 `colors.scrim` 与 `colors.inverseOnSurface` 的引用。

> **零越界确认**：未触碰 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
> **静态复检**：全部 9 个页面及拆分文件中 `VENIRE_EXPRESSIVE_SURFACES`、`getMeScheme`、`FOLLOWING_M3_COLORS`、`DISCOVER_CATEGORY_SEEDS` 与硬编码旧绿/纯黑壳子色值均为 **0 命中**（仅保留 `PtiloDiscoverPage.tsx` 中 WCAG 对比度兜底 `#F6F8FA`/`#121417`）。

---

## 2. 执行命令与退出码

| 步骤 | 命令 | 退出码 | 结果摘要 |
| --- | --- | --- | --- |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running, `IPC: listening on 127.0.0.1:27654` |
| 独立 R54 Harness 静态检查 | `cd nsh/migration/screenshots/r54_neon_nsh38_parity_pass && nsh check --offline`（经 Zeron MCP） | `0` | `✓ No type errors in .`（真实 `nsh-m3 0.3.3`，5 页零报错） |
| `nsh/workbench` 全量检查 | `cd nsh/workbench && nsh check --offline`（经 Zeron MCP） | `1` | **本轮 9 个 Ptilo 文件 0 报错**；报错全部来自其他并行组的 `RossiReader*.tsx`、`ptilo_quick_review_*.tsx`、`FreyaAndroidAuthGuide*.tsx`、`src/app/main.tsx`、`src/skwirReaderBridge.test.ts` |
| 独立 R54 双端三主题截图 | `cd nsh/migration/screenshots/r54_neon_nsh38_parity_pass && nsh test --offline --target macos --headless`（经 Zeron MCP） | `0` | 全部 5 页 × 4 视图（Desktop Dark/Light/Energy + Mobile Dark）共 **20 张**真实分辨率原图生成完毕 |
| 四联图批量生成 | `python3 nsh/migration/tools/compare_parity.py <flutter> <nsh> <out> <title>` × 10 | `0`（10/10） | 生成 Desktop 5 张 + Mobile 5 张共 **10 张四联对比图** |

---

## 3. 暗 / 亮 / Energy 三主题像素实测验证

抽样核对 20 张原图画布色值与目视审查：

| 页面 | Desktop Dark (`ptiloSage`) | Desktop Light (`ptiloSage`) | Desktop Energy (`energy`) | 目视审查结论 |
| --- | --- | --- | --- | --- |
| `PtiloRecommendPage` | `1920×1209`, `#12140f` | `1920×1209`, `#f9faf0` | `1920×1209`, `#000000` | 三主题切换干净；Energy 全中性灰无蓝染无绿染 |
| `PtiloDiscoverPage` | `1920×1209`, `#11150f` | `1920×1209`, `#f7fbf1` | `1920×1209`, `#000000` | `最新投稿`/`本月收藏` 在 Energy 下已消除蓝染恢复中性灰；`VenireCoverTintedBentoCard` / `deriveCoverTintedSurface` 内部组件在 Energy 下仍有蓝色混色残留（见第 5 节遗留项） |
| `PtiloFollowingPage` | `1920×1209`, `#12140f` | `1920×1209`, `#f9faf0` | `1920×1209`, `#000000` | 三主题画布与卡片色值准确响应 |
| `PtiloLibraryPage` | `1920×1209`, `#12140f` | `1920×1209`, `#f9faf0` | `1920×1209`, `#000000` | 三主题切换干净；Energy 纯中性灰高对比度 |
| `PtiloMePage` | `1920×1209`, `#12140f` | `1920×1209`, `#f9faf0` | `1920×1209`, `#000000` | Dark/Light/Energy 三主题卡片、Bento 统计块与按钮均无硬编码残留 |

---

## 4. 双端四联图对比指标 (`MAE` & `Match(<=12)`)

原图目录：`nsh/migration/screenshots/r54_neon_nsh38_parity_pass/raw/`
四联图目录：`nsh/migration/screenshots/r54_neon_nsh38_parity_pass/compare/`

| 形态 | 页面 | NSH 原图 | 四联对比图 | `MAE` | `Match(<=12)` |
| --- | --- | --- | --- | ---: | ---: |
| Desktop (`1920×1209`) | `PtiloRecommendPage` | `raw/recommend_desktop_dark.png` | `compare/recommend_desktop_4panel.png` | `82.82` | `15.1%` |
| Desktop (`1920×1209`) | `PtiloDiscoverPage` | `raw/discover_desktop_dark.png` | `compare/discover_desktop_4panel.png` | `81.00` | `11.8%` |
| Desktop (`1920×1209`) | `PtiloFollowingPage` | `raw/following_desktop_dark.png` | `compare/following_desktop_4panel.png` | `72.12` | `16.9%` |
| Desktop (`1920×1209`) | `PtiloLibraryPage` | `raw/library_desktop_dark.png` | `compare/library_desktop_4panel.png` | `79.39` | `20.2%` |
| Desktop (`1920×1209`) | `PtiloMePage` | `raw/me_desktop_dark.png` | `compare/me_desktop_4panel.png` | `33.94` | `46.1%` |
| Mobile (`585×1209`) | `PtiloRecommendPage` | `raw/recommend_mobile_dark.png` | `compare/recommend_mobile_4panel.png` | `82.28` | `19.2%` |
| Mobile (`585×1209`) | `PtiloDiscoverPage` | `raw/discover_mobile_dark.png` | `compare/discover_mobile_4panel.png` | `87.13` | `14.1%` |
| Mobile (`585×1209`) | `PtiloFollowingPage` | `raw/following_mobile_dark.png` | `compare/following_mobile_4panel.png` | `81.65` | `16.9%` |
| Mobile (`585×1209`) | `PtiloLibraryPage` | `raw/library_mobile_dark.png` | `compare/library_mobile_4panel.png` | `76.24` | `21.9%` |
| Mobile (`585×1209`) | `PtiloMePage` | `raw/me_mobile_dark.png` | `compare/me_mobile_4panel.png` | `43.98` | `37.1%` |

---

## 5. 主要差异与剩余阻塞项（为何维持 `PARTIAL`）

1. **基线数据与外框差异（像素 MAE 主因）**：`flutter_latest/ptilo/` 基线图来自真实在线 App（含左侧固定导航栏 `NavigationRail` + 真实线上 Pixiv 封面/登录账号 `canwang`），而独立 NSH harness 仅挂载单页组件且使用离线本地 6 张示例图（`assets/art_{0..5}.jpg`）与未登录态，导致内容像素差主导 `MAE`（仅 `PtiloMePage` 桌面端达到 `46.1%`）。
2. **`VenireCoverTintedBentoCard` / `deriveCoverTintedSurface` Energy 模式蓝色残留**：在 `PtiloDiscoverPage` 的 Energy 截图中，`最新投稿` 与 `本月收藏` 已恢复纯中性灰，但依赖 `VenireCoverTintedBentoCard` 与 `deriveCoverTintedSurface` 的 `#1/#2/#3`、`Pixivision` 与 `Shaft` 卡片仍出现深蓝/钴蓝底色。需由 `expressive/` 组件维护者在 `deriveCoverTintedSurface` 中检测 `isEnergy` 时强制跳过色相混合，直接返回中性灰表面色。
3. **`PtiloMePage` 桌面端宽度占比**：独立渲染时 `PtiloMePage` 内容区居中收窄（约 880px 宽），而 Flutter 基线图在 `1920×1209` 下撑满全宽（扣除左侧导航栏），后续全壳联调时需统一最大容器宽度与双列比例。
4. **`nsh/workbench` 并行编译阻塞**：`nsh/workbench` 根目录下 `nsh check --offline` 目前因其他并行组未迁移完 `Each`/`VNode`/`IconButton.icon` 报错（`RossiReader*.tsx`、`ptilo_quick_review_*.tsx`、`FreyaAndroidAuthGuide*.tsx`），本轮 5 个 Ptilo 页面本身零报错。
