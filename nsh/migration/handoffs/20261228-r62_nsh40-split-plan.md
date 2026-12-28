# V28-R62-NSH40-SPLIT-OVER-1000-PLAN · `nsh/` 超 1000 行非测试源码盘点与 `PtiloDiscoverPage.tsx` 安全拆分交接

- **Task**: `V28-R62-NSH40-SPLIT-OVER-1000-PLAN`
- **Card**: `NSH-40`（`ordinal: 40000`，`status: In Progress`，`dependencies: []`）
- **Status**: `DONE_PENDING_HOST_VERIFY`（已完成 5 文件定位、`PtiloDiscoverPage.tsx` 安全拆分与静态校验；因沙箱限制无法执行 `/Users/glow/.nsh/bin/nsh`，未取得实时 `nsh check` / `nsh test` 通过输出，**未标 `VERIFIED`**）
- **Scope**: 仅改动 `nsh/workbench/pages/PtiloDiscoverPage.tsx`、新增 4 个同目录拆分子模块及本 handoff。未修改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 1. `nsh/` 中超过 `AGENTS.md` 1000 行红线的 5 个非测试源码文件

扫描口径：`nsh/` 下 `.ts/.tsx/.rs/.js/.jsx/.mjs/.cjs`，排除 `node_modules`、`target`、`dist`、`build`、`.git`、`migration`、`handoffs`、`artifacts`、`out`、`vendor`、`coverage`、`.turbo`、`pkg` 及测试文件（`*.test.*`、`*.spec.*`、`*_test.*`、`*_tests.*`、`tests/`、`__tests__/`）。

| # | 行数 | 文件路径 | 建议拆分策略 |
| --- | ---: | --- | --- |
| 1 | **2014** | `nsh/workbench/pages/PtiloDiscoverPage.tsx` | **本轮已完成拆分**（最大文件、干净无未提交冲突，拆为 5 个 `<= 566` 行模块） |
| 2 | 1804 | `nsh/workbench/pages/PtiloRecommendPage.tsx` | 后续波次：按 `shared`（类型/常量/调色板）、Bento/卡片区、筛选栏/子视图、页面壳层拆为 3–4 个文件（各 `<= 600` 行） |
| 3 | 1801 | `nsh/workbench/pages/PtiloFollowingPage.tsx` | 后续波次：按 `shared`、画师列表/筛选条、动态卡片网格、页面壳层拆为 3–4 个文件（各 `<= 600` 行） |
| 4 | 1058 | `nsh/workbench/pages/PtiloSettingsPage.tsx` | 后续波次：按主题/外观、浏览与卡片、语言与高级设置分组拆出独立 section 组件（各 `<= 600` 行） |
| 5 | 1057 | `nsh/workbench/src/freyaSharedStore.ts` | 后续波次：按类型与默认配置、持久化 I/O（`~/.freya/`）、响应式 Store 与 Action 拆分；因多页共享，建议协调窗口单独执行 |

## 2. 本轮 `PtiloDiscoverPage.tsx` 安全拆分结果（均 `<= 600` 行）

沿用 `nsh/workbench/pages/` 既有命名风格（参考 `ptilo_library_page_sections.tsx`、`ptilo_me_page_board.tsx`、`ptilo_me_page_parts.tsx`），按原文行块精确切分，不改动 JSX、样式、无障碍标签与业务逻辑：

| 文件路径 | 行数 | 职责 |
| --- | ---: | --- |
| `nsh/workbench/pages/PtiloDiscoverPage.tsx` | **566** | 入口与 `PtiloDiscoverPageInner` / `PtiloDiscoverPage`；通过 `export { ... }` 原样重导出全部 15 个原有公共符号 |
| `nsh/workbench/pages/ptilo_discover_page_shared.tsx` | **453** | 公共类型、常量、`DISCOVER_ICON_SVGS`、`DiscoverIcon`、`pickContrastInk`、`useDiscoverSemanticPalette`、`DiscoverShapeBadge`、`DiscoverActionCluster`、`DiscoverArtworkHeroTile`、`WidgetEditHeader` |
| `nsh/workbench/pages/ptilo_discover_page_bento.tsx` | **488** | `DiscoverHottestHeroBento`、`DiscoverLatestPulseStrip`、`DiscoverMonthlyCuratedBento` |
| `nsh/workbench/pages/ptilo_discover_page_shelves.tsx` | **326** | `DiscoverHotTagsShelf`、`DiscoverPixivisionShelf`、`DiscoverShaftRanksBento` |
| `nsh/workbench/pages/ptilo_discover_page_views.tsx` | **329** | `DiscoverSubChannelView`、`DiscoverShaftRankBoardView` |

全部 15 个原外部导出符号已保留在 `nsh/workbench/pages/PtiloDiscoverPage.tsx`：
`DISCOVER_REFRESH_THROTTLE_MS`、`DISCOVER_RETRY_COOLDOWN_MS`、`PTILO_DISCOVER_CHANNELS`、`PTILO_DISCOVER_RANKING_PERIODS`、`PTILO_SHAFT_RANK_CHANNELS`、`PtiloDiscoverChannel`、`PtiloDiscoverGlyphName`、`PtiloDiscoverMediaLens`、`PtiloDiscoverPage`、`PtiloDiscoverPageProps`、`PtiloDiscoverRankingPeriod`、`PtiloDiscoverSpotlightArticle`、`PtiloShaftArtistRankPreview`、`PtiloShaftRankChannelId`、`PtiloShaftRankEntry`。

## 3. 已执行验证与阻塞

- `/Users/glow/.local/zeron-cli/zeron status` → `exit 0`（`Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`）。
- Python 行数与括号平衡校验（5 个文件）→ `exit 0`：`PtiloDiscoverPage.tsx=566`、`ptilo_discover_page_shared.tsx=453`、`ptilo_discover_page_bento.tsx=488`、`ptilo_discover_page_shelves.tsx=326`、`ptilo_discover_page_views.tsx=329`，全部 `brace_diff=0`、`paren_diff=0`。
- Python 导出符号校验 → `exit 0`：`ALL 15 exports verified present in PtiloDiscoverPage.tsx`。
- `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test DiscoverShowcase.test.tsx --offline` → 沙箱输出 `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（未能运行 `nsh` 二进制）。
- 本轮为纯代码结构拆分，零视觉/交互改动，未采集截图或四联图。

## 4. 宿主剩余验证步骤

1. 在宿主终端运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test DiscoverShowcase.test.tsx --offline
   ```
2. 确认类型检查与 `DiscoverShowcase.test.tsx` 全部通过后，再按同样方式排期拆分 `PtiloRecommendPage.tsx`（1804）、`PtiloFollowingPage.tsx`（1801）、`PtiloSettingsPage.tsx`（1058）与 `freyaSharedStore.ts`（1057）。
