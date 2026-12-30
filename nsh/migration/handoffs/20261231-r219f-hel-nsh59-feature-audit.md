# 20261231-r219f-hel-nsh59-feature-audit

- **Task**: `V29-R219F-HEL-NSH59-FEATURE-AUDIT` — NSH-59 未移植与仅外观占位功能静态巡检
- **From**: `r219f-hel` (read-only static audit)
- **To**: `coordinator` / `Neon` / `Helium`
- **Card**: `backlog/tasks/nsh-59 - 全量功能完美移植持续巡检-扫描未移植与仅外观占位功能.md` (`status: To Do`, `priority: high`, `dependencies: []`)
- **Status**: **AUDIT COMPLETE (READ-ONLY)** — **NOT `VERIFIED`**
- **Scope**: 只读扫描 `nsh/workbench/pages/`（46 个非测试/非 `.d.ts` 源码文件）、`nsh/packages/venire-ui/src/`（665 个非测试/非 `.d.ts` 源码文件），并复核 `nsh/workbench/src/AppWorkspacePages.tsx`、`nsh/workbench/App.tsx` 与 `nsh/migration/ledger/` 既有台账；对照上一轮 `20261230-r213d_hel-nsh59-audit.md`。
- **Guardrails**: 未修改产品源码、未修改 `nsh/migration/ledger/`、未标 `VERIFIED`、未执行 `git commit`。

---

## 1. 验收台账快照（`nsh/migration/ledger/`）

1. **`ptilo_batch1_ledger.md`**：
   - 仅 `Group E`（`migration/tools/`）与 `Shared Layer` 标为 `VERIFIED`；`Group C` 为 `REAL_ENERGY_VERIFIED`，`Group G` 为 `ENERGY_VERIFIED`，`Group F` 为 `REAL_BASELINE_COMPARED`，`Shell` 为 `UI_VERIFIED`。
   - **待补真实基线 / 审计**：`Group A`（`VenireSidebar`）与 `Group B`（`SidebarWorkspaceBubbles`）仍为 `AUDIT_PENDING`；`Group D`（`PtiloFeedCards`）、`Local Ranking`、`Tag & Article` 仍为 `NEEDS_REAL_BASELINE`。
2. **`reader-feature-ledger.json`（`task: NSH-85`，共 105 项）**：
   - `NOT_STARTED`: **77** 项；`PARTIAL`: **28** 项（**0 项 `VERIFIED`**）。
   - 分层统计：`Rust engine`（`NOT_STARTED: 43`, `PARTIAL: 4`）；`TSX`（`NOT_STARTED: 24`, `PARTIAL: 20`）；`renderer`（`NOT_STARTED: 10`, `PARTIAL: 4`）。

---

## 2. 扫描统计（排除 `.test.ts` / `.test.tsx` / `.d.ts`）

- 文件规模：`nsh/workbench/pages/` **46** 个；`nsh/packages/venire-ui/src/` **665** 个。
- `*.gen.tsx` / `*.gen.ts`（在扫描目录下）：**0** 个；但在 `nsh/workbench/src/ptilo/` 仍保留 **2 个**：`catalog.gen.ts`（589 行）与 `search.gen.ts`（18 行）。
- 特征命中汇总：
  - `empty_cb`（空回调）：**6** 处（其中 **1** 处为真实 UI 按钮空回调，其余 5 处为 Promise 吞错/取消监听返回值/默认空钩子）。
  - `console_log` / `console.warn`：**1** 处（`nsh/workbench/pages/ptilo_following_page_shared.tsx:139`）。
  - `noop/stub/mock/fake`（非注释行）：**6** 处（1 处枚举返回值 + 4 处 `catch { /* noop */ }`）。
  - `gen_remnant`（注释引用 `.gen.*`）：**5** 处。
  - `fixture_ref`：**10** 处（多数为显式 `useFixtures` 门控、注释或示例组件）。
- `nsh/workbench/App.tsx` 当前为 **538 行**（仍 `< 600` 行目标线，较 `r213d` 的 466 行增长 72 行）。

---

## 3. 结构化缺口清单（按模块与优先级）

### P0 — 真实路由断链 / 假数据 / 按钮空回调

| # | 模块 | 文件:行号 | 缺失行为 / 现状（实读证据） | Flutter 对应实现 | 建议归属（Owner / 卡） |
| --- | --- | --- | --- | --- | --- |
| P0-1 | 壳层路由 / 推荐页 | `nsh/workbench/src/AppWorkspacePages.tsx:429`、`nsh/workbench/App.tsx:425` | `onOpenRanking={() => props.onSelectNav("ranking")}` 与气泡 `case "localRanking": handleSelectNav("ranking")`，但 `AppWorkspacePages.tsx` 仍**无 `selectedNav() === "ranking"` 分支**，实际静默回退到 `else` 的 `PtiloRecommendPage`。 | `vendor/ptilo/flutter/lib/features/discover/`（本地排行/采集页） | **Helium** / `NSH-55` |
| P0-2 | 我的（Me）历史 | `nsh/workbench/src/AppWorkspacePages.tsx:327` | 仍传入 `historyItems={props.artworks().slice(0, 8)}`，用当前信息流前 8 项冒充浏览历史，未接真实 Rust / `~/.freya/` 历史记录。 | `vendor/ptilo/flutter/lib/features/me/` 与历史存储 | **Neon** / `NSH-48`、`NSH-49` |
| P0-3 | 下载中心 | `nsh/workbench/src/AppWorkspacePages.tsx:360`、`369` | `history={() => []}` 硬编码空历史；单条重试 `onRetry={() => retryFailedDownloads()}` 实际触发全部失败任务重试而非指定任务。 | `vendor/ptilo/flutter/lib/features/downloads/`、`flutter/packages/venire_shared_download/` | **Neon** / `NSH-48` |
| P0-4 | **新增** Rossi 书架 | `nsh/workbench/pages/rossi/RossiBookshelfPage.tsx:110` | 收藏分类文件夹 `Chip` 绑定空回调 **`onPress={() => {}}`**，点击文件夹无法按文件夹筛选收藏列表；且第 36-37 行 `case "cloud": return [];` 云收藏尚未接数据源。 | `vendor/rossi/` 书架文件夹筛选与云收藏 | **Helium**（UI 选中态与筛选接线）+ **Neon**（云收藏数据源）/ `NSH-95` |

### P1 — 仅局部状态 / 参数丢失 / 遗留 `.gen.ts` 桥接

| # | 模块 | 文件:行号 | 缺失行为 / 现状（实读证据） | Flutter 对应实现 | 建议归属（Owner / 卡） |
| --- | --- | --- | --- | --- | --- |
| P1-1 | 推荐页画师跳转 | `nsh/workbench/src/AppWorkspacePages.tsx:427` | `PtiloRecommendPage` 的 `onOpenArtist={() => props.onSelectNav("search")}` 仍丢弃画师参数（同文件 `L274/275/291/428` 的发现页/关注页/标签跳转已改用 `searchFor` 传参）。 | `vendor/ptilo/flutter/lib/features/search/`、`flutter/packages/venire_search/` | **Helium** / `NSH-56` |
| P1-2 | 快速回顾（Quick Review） | `nsh/workbench/pages/PtiloQuickReviewShellPage.tsx:108-116`、`271-279`、`425-441` | `reviewPreferences` 初始化为硬编码默认值（`source: "following"`, `batchSize: 40`, `filterRead: true`, `includePartialImages: true`, `media: "illustrations"`, `openDetailOnImageTap: true`）；`onSave` 仅把 `layout` 映射为 `presentation` 落盘，其余 6 项未持久化；`handleResetRead` 仅重置内存 `undoStack`/`activeIndex`/`batchIndex`。 | `vendor/ptilo/flutter/lib/features/quick_review/`、`flutter/packages/venire_quick_review/` | **Helium**（偏好表单接线）+ **Neon**（持久键与重置接口）/ `NSH-54` |
| P1-3 | 小说外部打开 | `nsh/packages/venire-ui/src/components/detail/PtiloNovelExternalOpenAdapter.tsx:206`、`326`、`360` | 缺省分支仍返回占位错误文案：`未接入正文读取接口，请先加载小说正文`、`未接入网页打开能力`、`未接入程序选择能力`。 | `vendor/ptilo/flutter/lib/features/detail/ptilo_novel_external_open.dart` | **Neon** / `NSH-46` |
| P1-4 | X 工作区 | `nsh/packages/venire-ui/src/components/x/ptilo_x_page.tsx:407`、`420`、`421`、`426`、`431` | 当 `dataSourceReady !== true` 时直接显示「`待接入数据源` / `未接入数据源`」占位卡片；同时 `nsh/packages/venire-ui/src/components/x/XDmMessageRow.tsx:2` 标注 `Offline read-only fixtures only`。 | `vendor/ptilo/flutter/lib/features/x/ptilo_x_page.dart` | **Neon** / `NSH-29`、`NSH-47` |
| P1-5 | 遗留 `.gen.ts` 桥接 | `nsh/workbench/src/ptilo/catalog.gen.ts`（589 行）、`nsh/workbench/src/ptilo/search.gen.ts`（18 行）；引用方：`PtiloLocalRankingRpcAdapter.ts:7`、`PtiloSearchSmartRouter.ts:5` | 仍保留生成式 `.gen.ts` 桥接产物，尚未全部收口为手写薄适配器或 `nshm` 原生模块声明。 | `bridges/ptilo_bridge/lib/src/ptilo_core_client.dart` | **Neon** / `NSH-43`、`NSH-60` |

### P2 — 宿主扩展未集成 / 死代码 / 预览与只读兜底

| # | 模块 | 文件:行号 | 缺失行为 / 现状（实读证据） | Flutter 对应实现 | 建议归属（Owner / 卡） |
| --- | --- | --- | --- | --- | --- |
| P2-1 | Web Media / 内置浏览器 | `nsh/packages/venire-ui/src/components/web_media/PtiloWebMediaAdapter.tsx:53-62`、`145` | `DEFAULT_OTOBAN_HOST_PROBE` 固定返回 `available: false`、`reason: "extension_not_integrated"`，仅展示降级卡片与外部浏览器打开按钮。 | `vendor/ptilo/flutter/lib/features/web_media/ptilo_web_media_browser.dart` | **Neon** / `NSH-32`（Otoban 宿主适配） |
| P2-2 | 壳层顶栏死代码 | `nsh/workbench/App.tsx:264-266` | `void topBarOverflowOpen; void pageTitle; void actions;` 顶栏动作已计算但未在壳层渲染。 | `vendor/ptilo/flutter/lib/shell/` | **Helium** / `NSH-34`、`NSH-39` |
| P2-3 | 详情 / 轮播预览占位 | `nsh/packages/venire-ui/src/components/carousel/VenireGlobalCarouselShowcase.tsx:12`、`81` | 使用硬编码 `SAMPLE_SLIDES`（Showcase 组件，非生产路由，但需确认无业务页误引用）。 | `flutter/packages/venire_design_system/` | **Helium** / `NSH-40` |
| P2-4 | 媒体与下载默认静默回退 | `nsh/packages/venire-ui/src/components/downloads/shared_download_parity.ts:461`、`media_player_fushi_transport.ts:411`、`media_player_mpv_transport_parity.ts:336`、`media_player_webview_transport_parity.ts:193`、`269` | `ensureParentDir: async () => {}` 为默认空实现，4 处传输层命令存在 `catch { /* noop */ }` 吞错。 | `flutter/packages/venire_shared_download/` 与播放器模块 | **Neon** / `NSH-48`、`NSH-74` |

---

## 4. 相对 `r213d` 的变化与已确认合规项

- **已改善（相较 `r213d`）**：`AppWorkspacePages.tsx:274`、`275`、`291`、`428` 的发现页/关注页/推荐页标签跳转已接入 `searchFor(tag)`，仅剩 `L427` 推荐页 `onOpenArtist` 仍未传参。
- **未发现 `.gen.tsx` 与未清理的 `⟦nX⟧` 源码桩位**；`dialogs/` 与 `x/ui/` 下仅保留历史注释（`Rewritten from AST stub`）。
- **`PtiloLibraryPage.tsx:40`**：静态 `DEFAULT_*` fixtures 受 `props.useFixtures === true` 门控（默认 `false`），生产环境走空态/加载态/错误态。
- **`alert` / `showToast` 假提示**：0 命中。

---

## 5. 执行命令、退出码与验证边界

| 命令 | 工作目录 | 退出码 | 关键结果 |
| --- | --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `/Users/glow/Base/Code/Freya/Venire` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Python 静态扫描（`reader-feature-ledger.json` 汇总 + `nsh/workbench/pages/` 与 `nsh/packages/venire-ui/src/` 正则扫描，结果写 `/tmp/nsh59_r219f_scan.json`） | `/Users/glow/Base/Code/Freya/Venire` | `0` | 扫描 46 + 665 文件；汇总如第 1~2 节 |
| Python 复核 `r213d` 发现项与非注释 `noop/stub/mock/fake` | `/Users/glow/Base/Code/Freya/Venire` | `0` | 确认 `ranking` 缺失、`historyItems` 占位、下载 `history`/`onRetry`、`L427` 丢参、`App.tsx:264-266` 死代码与 `catalog.gen.ts`/`search.gen.ts` 仍在 |

- **阻塞与未标 `VERIFIED` 原因**：
  1. 本轮任务定位为**只读静态巡检**（不改产品源码、不改 ledger、不标 `VERIFIED`、不提交）。
  2. `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，本轮未采集 Flutter 与 NSH 实时截图，未生成四联对比图（无原图路径、四联图路径、MAE、`Match(<=12)`）。
  3. 后续需修复时，建议按 **P0-4（`RossiBookshelfPage.tsx:110` 文件夹筛选）→ P0-1（`ranking` 路由）→ P0-2/P0-3（Me 历史 & 下载历史/单条重试）→ P1-1（`AppWorkspacePages.tsx:427` 画师参数）→ P1-2（回顾偏好全量落盘）** 顺序拆派至对应 Neon / Helium 执行会话，并在独立 harness 中补跑四联图验收。
