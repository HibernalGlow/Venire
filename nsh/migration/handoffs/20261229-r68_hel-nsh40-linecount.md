# V28-R68-HEL-NSH40-LINECOUNT-AUDIT · `nsh/` 全仓非测试源码行数审计交接

- **Task**: `V28-R68-HEL-NSH40-LINECOUNT-AUDIT`（`r68-hel-nsh40-linecount`）
- **Card**: `NSH-40`（`[细节打磨] 跨页小细节缺陷巡检与修复（图标/圆角/截断/间距/状态一致性）`）
- **Based on**: `nsh/migration/handoffs/20261228-r62_nsh40-split-plan.md`、`nsh/migration/handoffs/20261229-r65_neon-nsh40-slim.md`
- **Status**: `DONE`（已完成 `nsh/` 全仓非测试源码实时行数扫描、`App.tsx <= 600` 行红线复核、当前超 1000 行文件精确结构拆解与拆分边界更新；只读审计未改动业务代码、未修改 `vendor/`、未执行 `git commit`）
- **Environment Check**: `/Users/glow/.local/zeron-cli/zeron status` exit code `0`（`Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654`）

## 1. 全仓扫描范围与分桶汇总

扫描口径：`nsh/` 下 `.ts/.tsx/.js/.jsx/.mjs/.cjs/.rs/.css/.scss/.wgsl/.glsl/.py/.sh/.dart/.swift/.kt/.java`，排除 `node_modules/`、`dist/`、`target/`、`build/`、`.git/`、`.nsh/`、`__tests__/`、`tests/`、`test/`、`*.test.*`、`*.spec.*`、`*_test.*`、`test_*`、`*.d.ts` 及 `nsh/migration/screenshots/*`。

- **扫描文件总数**: `804` 个非测试源码文件
- **总代码行数**: `219,458` 行
- **> 1000 行（违背 `AGENTS.md` 硬上限）**: **`4`** 个
- **900–1000 行（高危观察名单）**: `6` 个
- **800–899 行**: `9` 个
- **700–799 行**: `26` 个
- **600–699 行**: `31` 个

### 关键红线复核：`App.tsx`

| 文件路径 | 实际行数 | `AGENTS.md` 目标 / 硬上限 | 结论 |
| --- | ---: | --- | --- |
| `nsh/workbench/App.tsx` | **436** | 目标 `<= 600` 行 / 硬上限 `<= 1000` 行 | **PASS**（低于目标上限 164 行） |
| `nsh/workbench/src/App.tsx` | **43** | — | PASS |
| `nsh/spikes/reader-gpu/App.tsx` | **47** | — | PASS |

注：`nsh/migration/ptilo_ast/lanes/G/App.tsx`（800 行）与 `nsh/migration/screenshots/group_p0_topcustom/App.tsx`（699 行）均为迁移快照/截图脚本，非主壳层入口。

## 2. 当前仍超 1000 行的 4 个非测试源码文件与建议拆分边界

相比 `r62`（5 个）与 `r65`（已拆 `PtiloDiscoverPage.tsx` 与 `PtiloFollowingPage.tsx`），当前仅剩 **4 个**非测试源码文件超过 1000 行。以下边界基于实时 `grep` 导出的符号与行号整理：

| # | 行数 | 文件路径 | 内部结构锚点（实时行号） | 建议拆分边界（每模块目标 `<= 600` 行） | 风险 / 优先级 |
| --- | ---: | --- | --- | --- | --- |
| 1 | **1815** | `nsh/workbench/pages/PtiloRecommendPage.tsx` | L73–245 类型/常量/`mapThemeColorsToPalette`/`INFO_STYLE_LABELS`/`ASPECT_MODE_LABELS`/`LENS_LABELS`；L252–306 `ExpressiveRankBadge`；L307–429 `RecommendRankingStrip`；L430–540 `HistoryBatchCard`；L541–850 `RecommendArtworkCard`；L851–1790 `PtiloRecommendPageInner`；L1791–1815 `PtiloRecommendPage` | 拆为 4 个同目录文件（沿用 `ptilo_recommend_page_*.tsx`）：<br>1. `ptilo_recommend_page_shared.tsx`（类型、常量、调色板与标签映射，~200 行）<br>2. `ptilo_recommend_page_cards.tsx`（`ExpressiveRankBadge`、`HistoryBatchCard`、`RecommendArtworkCard`，~520 行）<br>3. `ptilo_recommend_page_sections.tsx`（`RecommendRankingStrip` 及工具栏/筛选/子区块从 Inner 抽离，~500 行）<br>4. `PtiloRecommendPage.tsx`（保留主壳层装配与全部原有 `export`，~550 行） | **P0**（最大超限文件） |
| 2 | **1058** | `nsh/workbench/pages/PtiloSettingsPage.tsx` | L45–159 `PtiloSettingSectionId`/`PTILO_SETTINGS_SECTIONS`/`SECTION_BY_ID`；L160–265 `BentoCardVisual`；L266–1044 `PtiloSettingsPageInner`；L1045–1058 `PtiloSettingsPage` | 拆为 3 个同目录文件：<br>1. `ptilo_settings_page_shared.tsx`（类型、section 配置元数据与 `SECTION_BY_ID`，~160 行）<br>2. `ptilo_settings_page_visuals.tsx`（`BentoCardVisual` 及分组预览/卡片区块，~450 行）<br>3. `PtiloSettingsPage.tsx`（主壳层、状态与导出，~450 行） | **P1** |
| 3 | **1057** | `nsh/workbench/src/freyaSharedStore.ts` | L88–114 类型导出、`FreyaBackendAdapter`、`DEFAULT_ADAPTER`；L115–1056 `createFreyaSharedStore` 单一巨型工厂；L1057 `FreyaSharedStore` | 拆为 3 个子模块（**协调窗口单独执行**，多页共享依赖）：<br>1. `freyaSharedStoreTypes.ts`（类型、`FreyaBackendAdapter`、`DEFAULT_ADAPTER`）<br>2. `freyaSharedStorePersistence.ts`（`~/.freya/` 读写、序列化与迁移适配）<br>3. `freyaSharedStore.ts`（仅组装响应式 Store、Actions 与对外类型重导出） | **P1**（高扇入共享文件） |
| 4 | **1030** | `nsh/workbench/pages/PtiloMePage.tsx` | L115–231 类型定义与 `PtiloMePageProps`；L232–999 `PtiloMePageInner`；L1000–1030 `PtiloMePage` | 沿用同目录既有 `ptilo_me_page_board.tsx` / `ptilo_me_page_parts.tsx` 规范，将 `PtiloMePageInner` 内独立 UI 区块（顶部资料头、统计/快捷入口、分栏内容）与 Props 类型拆出，主入口收敛至 `<= 580` 行 | **P1** |

## 3. 900–1000 行高危观察名单（随时可能突破红线）

| # | 行数 | 文件路径 | 备注 |
| --- | ---: | --- | --- |
| 1 | **999** | `nsh/workbench/pages/PtiloLibraryPage.tsx` | 距 1000 行仅差 **1 行**；建议下次修改时顺手将 `Library*` 类型与常量（L64–259）拆入 `ptilo_library_page_shared.tsx` |
| 2 | 975 | `nsh/workbench/search/searchBackend.ts` | 后端检索逻辑 |
| 3 | 971 | `nsh/workbench/WulfperlSkwirTabView.tsx` | Skwir 页签视图 |
| 4 | 969 | `nsh/workbench/src/ptiloBackend.ts` | Ptilo 后端适配器 |
| 5 | 930 | `nsh/packages/venire-ui/src/components/expressive/VenireEnergyDecorators.tsx` | 共享 UI 装饰层 |
| 6 | 926 | `nsh/workbench/PtiloSearchBoardView.tsx` | 搜索看板视图 |

## 4. 非源码类生成产物（单独列出，不计入源码违规）

以下 JSON 产物超过 1000 行，属于 AST 导出或本地默认快照，建议后续确认是否应继续归档或压缩：

- `nsh/migration/ptilo_ast/out/mapping.json`（1,064,421 行）
- `nsh/migration/ptilo_ast/out/page-ir.json`（926,158 行）
- `nsh/migration/ptilo_ast/out/manual-ast-audit.json`（16,219 行）
- `nsh/migration/ptilo_ast/out/rpc-catalog.json`（10,945 行）
- `nsh/migration/ptilo_ast/out/agent-files.json`（3,555 行）
- `nsh/migration/freya_real_defaults.json`（1,155 行）
- `nsh/migration/ir/freya_real_defaults.json`（1,099 行）

## 5. 验证命令与退出码

| 命令 | 退出码 | 关键结果 |
| --- | ---: | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Mode: synced`, `Engine: running (pid 47117)`, `IPC: not listening on 127.0.0.1:27654` |
| `find nsh -name "App.tsx" ... -exec wc -l {} +` | `0` | `nsh/workbench/App.tsx = 436` 行（`<= 600` PASS） |
| `find nsh -type f (...) -exec wc -l {} + \| sort -rn \| head -n 50` | `0` | 804 个非测试源码文件共 219,458 行；>1000 行源码文件精确为 4 个 |
| 超 1000 行文件 + `PtiloLibraryPage.tsx` 符号 `grep -nE` | `0` | 已获取所有目标文件的精确函数/区块行号与拆分锚点 |

本任务为纯只读审计与 handoff 更新，未修改任何源码文件，未触碰 `vendor/`，未执行 `git commit`。
