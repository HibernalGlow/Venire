---
id: 20261231-0426_hel-to-coordinator_v29-r226-nsh59-feature-audit
from: hel-r226
to: coordinator
task: NSH-59
type: handoff
status: open
created: 2026-12-31 04:26
---

# 20261231-0426_hel-to-coordinator_v29-r226-nsh59-feature-audit

- **Unique Marker**: `[V29-R226-HEL-NSH59]`
- **Card**: `backlog/tasks/nsh-59 - 全量功能完美移植持续巡检-扫描未移植与仅外观占位功能.md` (`status: To Do`, `priority: high`, `dependencies: []`)
- **Repo Baseline**: `d49b5afc` (`docs(nsh): archive R223 and NSH-89 handoff receipts`)
- **Unified Build Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Status**: **AUDIT COMPLETE (READ-ONLY)** — **NOT `VERIFIED`**

## 摘要

在 `d49b5afc` 上完成对 `nsh/workbench/App.tsx`、`nsh/workbench/src/`、`nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/`（共 **864** 个非测试/非 `.d.ts` TS/TSX 文件）的只读静态巡检，并与 `r219f` 报告及 `nsh/migration/ledger/` 台账交叉复核。全过程只读业务源码、未修改共享热点文件、未修改系统设置、未执行 `git commit`。

## 1. 扫描统计与台账快照

- **源码文件规模**：**864** 个（排除 `.test.ts` / `.test.tsx` / `.d.ts`）。
- **遗留生成式文件 (`*.gen.ts` / `*.gen.tsx`)**：**2** 个（均在 `nsh/workbench/src/ptilo/`）：
  - `nsh/workbench/src/ptilo/catalog.gen.ts`（589 行）
  - `nsh/workbench/src/ptilo/search.gen.ts`（18 行，第 2 行 `import { dispatch } from "./catalog.gen";`）
  - 引用/契约关联：`PtiloLocalRankingRpcAdapter.ts:7`、`PtiloSearchSmartRouter.ts:5`（注释引用）。
- **特征命中统计**（产物：`/tmp/nsh59_r226_scan.json`）：
  - `empty_ui_cb`: **1**（真实 UI 按钮空回调）
  - `stub_marker` (`⟦`): **2**（均为历史清理注释：`ptilo_search_artist_and_result_slivers.tsx:2`、`ptilo_search_grouping_widgets.tsx:2`，无残留源码桩）
  - `console_log` / `console_warn`: **13**（均在错误处理/降级路径）
  - `alert_toast`: **0**
  - `todo_fixme`: **0**
  - `empty_catch`: **35**（主要分布在 `module_prisma/`、`venire_browser/`、`venire_diagnostics_core.ts`、`media/`）
  - `noop_stub_mock`: **16**（含 `downloadStorageAdapter.ts` 与 `PtiloDetailCommentsParts.tsx` 的 `"noop"` 枚举返回值，以及 `venire_diagnostics_core.ts`、`media/` 的 `catch { /* noop */ }`）
  - `unwired_zh`: **31**（含真实未接入提示、合法空态文案及设计组件占位说明）
  - `fixture_ref`: **23**（含 `PtiloLibraryPage.tsx` 受 `useFixtures === true` 门控的 fixtures 及小说排版预览示例）
- **核心边界脚本**：`verify_nsh43_core_boundaries.py` 退出码 `0`（`PASS: NSH-43 boundary contract verified across 16 core/ crates`）。
- **验收台账快照**：
  - `nsh/migration/ledger/ptilo_batch1_ledger.md`：仅 `Group E` 与 `Shared Layer` 为 `VERIFIED`；`Group A`（`VenireSidebar`）、`Group B`（`SidebarWorkspaceBubbles`）为 `AUDIT_PENDING`；`Group D`（`PtiloFeedCards`）、`Local Ranking`、`Tag & Article` 为 `NEEDS_REAL_BASELINE`。
  - `nsh/migration/handoffs/reader-feature-ledger.json`（共 **105** 项）：`NOT_STARTED`: **77**、`PARTIAL`: **28**、`VERIFIED`: **0**（`Rust engine`: 43 / 4；`TSX`: 24 / 20；`renderer`: 10 / 4）。

## 2. 分类清单（已真实实现 / 仅外观占位 / 未移植）

### A. 已真实实现（主链路已接线，含显式门控空态）

| 模块 / 页面 | NSH 文件与函数/组件 | 说明 | 对应卡 |
| --- | --- | --- | --- |
| 桌面/移动端壳层与站点切换 | `nsh/workbench/App.tsx`（555 行，`App`）、`handleSwitchWorkspace`、`coordinateSiteSwitch` | 已接 `createFreyaSharedStore()`、`createAppBackendController()`、`createAppBubblesController()` 及响应式 `<760px`/`>=760px` 布局 | `NSH-39` / `NSH-42` |
| 发现页 (`discover`) | `nsh/workbench/src/AppWorkspacePages.tsx:261-278`（`PtiloDiscoverPage`） | 已接 `artworks`、`trendingTags`、`onOpenDetail`、`onOpenArtist: (_, name) => searchFor(name)`、`onOpenTagSearch: searchFor` | `NSH-13` |
| 关注页 (`following`) | `nsh/workbench/src/AppWorkspacePages.tsx:279-296`（`PtiloFollowingPage`） | 已接实时列表、书签切换、画师跳转 `searchFor(name)`、刷新与加载更多 | `NSH-79` |
| 媒体库 (`library`) | `nsh/workbench/src/AppWorkspacePages.tsx:297-318`、`nsh/workbench/pages/PtiloLibraryPage.tsx:120-182` | 生产默认走空态/真实数据源，静态 `DEFAULT_*` fixtures 严格受 `props.useFixtures === true` 门控 | `NSH-9` / `NSH-48` |
| 搜索工作区 (`search`) | `nsh/workbench/src/AppWorkspacePages.tsx:246-260`（`PtiloSearchBoardView`）、`PtiloSearchBoardSections.tsx:389,463` | 已接 `onSearchRemote`，且已移除硬编码占位预设与历史（改为真实空态提示） | `NSH-56` / `NSH-78` |
| 设置页 (`settings`) | `nsh/workbench/src/AppWorkspacePages.tsx:375-382`（`PtiloSettingsPage`） | 已接 `sharedStore` 与顶栏自定义编辑器 `PtiloTopBarCustomizerPanel` | `NSH-37` / `NSH-51` |
| Rust 核心边界 | `core/*`（16 个 crate） | `verify_nsh43_core_boundaries.py` 校验通过 | `NSH-43` |

### B. 仅外观占位 / 部分接线 / 假数据 / 死代码

| 优先级 | 模块 | 文件:行号与函数/组件 | 现状与证据 | Flutter 对应 / 建议卡 |
| --- | --- | --- | --- | --- |
| **P0** | Rossi 书架文件夹筛选 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:107-111`（`RossiBookshelfPage` / `Chip`） | 唯一命中的真实 UI 空回调：`onPress={() => {}}`，点击收藏文件夹无法筛选 | `vendor/rossi/` 书架 / `NSH-95` |
| **P0** | 我的（Me）浏览历史 | `nsh/workbench/src/AppWorkspacePages.tsx:327`（`PtiloMePage`） | `historyItems={props.artworks().slice(0, 8)}` 仍用当前信息流前 8 项冒充历史记录 | `vendor/ptilo/flutter/lib/features/me/` / `NSH-48`, `NSH-49` |
| **P0** | 下载中心历史与单条重试 | `nsh/workbench/src/AppWorkspacePages.tsx:360,369`（`PtiloDownloadsViewAdapter`） | `history={() => []}` 硬编码空历史；单条重试 `onRetry={() => retryFailedDownloads()}` 实际触发全部失败任务重试 | `flutter/packages/venire_shared_download/` / `NSH-48` |
| **P1** | 推荐页画师跳转丢参 | `nsh/workbench/src/AppWorkspacePages.tsx:427`（`PtiloRecommendPage`） | `onOpenArtist={() => props.onSelectNav("search")}` 丢弃画师名参数（对比同文件 `L274/L291` 已用 `searchFor(name)`） | `flutter/packages/venire_search/` / `NSH-56` |
| **P1** | 快速回顾偏好落盘与重置 | `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx:108-116,271-279,425-441` | `reviewPreferences` 初始值为硬编码默认；`onSave` 仅把 `layout` 映射为 `presentation` 落盘，其余 6 项未持久化；`handleResetRead` 仅重置内存态 | `flutter/packages/venire_quick_review/` / `NSH-54` |
| **P1** | X 工作区 / 私信行 | `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:407,420-421,426,431`、`XDmMessageRow.tsx:2` | `isUnwired` 分支直接展示「未接入数据源 / 待接入数据源」；`XDmMessageRow.tsx` 标注 `Offline read-only fixtures only` | `vendor/ptilo/flutter/lib/features/x/` / `NSH-29`, `NSH-47` |
| **P1** | 小说外部打开适配器 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:206,326,360` | 缺省返回「未接入正文读取接口 / 未接入网页打开能力 / 未接入程序选择能力」 | `vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart` / `NSH-46` |
| **P2** | 壳层顶栏死代码 | `nsh/workbench/App.tsx:264-266`（`App`） | `void topBarOverflowOpen; void pageTitle; void actions;` 计算了但未渲染 | `vendor/ptilo/flutter/lib/shell/` / `NSH-34`, `NSH-39` |
| **P2** | 遗留 `.gen.ts` 桥接 | `nsh/workbench/src/ptilo/catalog.gen.ts`（589 行）、`search.gen.ts`（18 行） | 仍未完全退役为手写薄适配器 / `nshm` 原生契约 | `bridges/ptilo_bridge/` / `NSH-43`, `NSH-60` |
| **P2** | 媒体/诊断静默吞错 | `media_player_fushi_transport.ts:411`、`media_player_mpv_transport_parity.ts:336`、`media_player_webview_transport_parity.ts:193,269`、`venire_diagnostics_core.ts:197,201,454` | 存在 `catch { /* noop */ }` 吞错 | `NSH-48`, `NSH-74` |

### C. 未移植 / 缺失路由 / 未接入数据源

| 优先级 | 模块 | 文件:行号 | 缺失点 | 建议卡 |
| --- | --- | --- | --- | --- |
| **P0** | 本地排行 (`ranking`) 路由缺失 | `nsh/workbench/src/AppWorkspacePages.tsx:429`、`nsh/workbench/App.tsx:425` | `onOpenRanking` 与气泡 `localRanking` 都跳 `"ranking"`，但 `AppWorkspacePages.tsx` 无 `selectedNav() === "ranking"` 分支，实际静默回退到 `PtiloRecommendPage` | `NSH-55` |
| **P0** | Rossi 云收藏数据源 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:36-37` | `case "cloud": return [];`，未接各 Breeze 插件云端收藏夹 | `NSH-95` |
| **P1** | Web Media / Otoban 扩展 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:53-58,145` | 宿主默认未接入 Otoban WebView 扩展，仅降级卡片与外部浏览器打开 | `NSH-32` |
| **P1** | 阅读器 Rust 引擎与渲染层 | `nsh/migration/handoffs/reader-feature-ledger.json` | 105 项功能中仍有 **77** 项 `NOT_STARTED`、**28** 项 `PARTIAL`（0 项 `VERIFIED`） | `NSH-83`~`NSH-86` |

## 3. 执行命令、退出码与产物路径

| 命令 | 退出码 | 关键输出 / 产物 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron tool list` | `0` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| Python 静态扫描（864 个 TS/TSX 源码） | `0` | `/tmp/nsh59_r226_scan.json` |
| `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target python3 nsh/migration/tools/verify_nsh43_core_boundaries.py` | `0` | `PASS: NSH-43 boundary contract verified across 16 core/ crates` |
| `git log -10 --oneline --no-decorate` | `0` | HEAD `d49b5afc` |

## 4. 阻塞与未标 `VERIFIED` 说明

1. 本任务为只读静态巡检（NSH-59），不改产品源码、不改台账、不提交。
2. `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，且当前终端未注入 `ZERON_RUN_FILE` / `ZERON_MCP_URL`，因此未能通过 Zeron IPC 实时采集 NSH 截图或生成本轮 `compare_parity.py` 四联图（`nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 下真实 Flutter 基线 PNG 已确认存在，可作为后续截图波次的输入）。
3. **剩余步骤（建议拆派修复顺序）**：
   - `P0`：`RossiBookshelfPage.tsx:110` 文件夹筛选与云收藏（`NSH-95`）→ `AppWorkspacePages.tsx` 补 `selectedNav() === "ranking"` 路由（`NSH-55`）→ Me 真实历史与下载中心真实历史/单条重试（`NSH-48`, `NSH-49`）。
   - `P1`：`AppWorkspacePages.tsx:427` 推荐页 `onOpenArtist` 传参（`NSH-56`）→ `PtiloQuickReviewShellPage.tsx` 全量偏好落盘与真实重置（`NSH-54`）→ X/小说外部打开数据源接入（`NSH-29`, `NSH-46`）。
   - `P2`：清理 `App.tsx:264-266` 死代码、退役 `catalog.gen.ts` / `search.gen.ts`（`NSH-43`, `NSH-60`）。
