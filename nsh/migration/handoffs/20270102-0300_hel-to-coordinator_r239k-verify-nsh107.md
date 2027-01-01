# Handoff: R239K — NSH-107 只读复核（防返工）

- **Marker**: `[V29-R239K-HEL-VERIFY-NSH-107]`
- **From**: `hel`
- **To**: `coordinator`
- **Task**: `NSH-107` — Rossi 绅士漫画实站详情、评论与站内搜索（ordinal: `107000`, status: `In Progress`, dependencies: `[]`）
- **Verdict**: **NOT VERIFIED（维持 In Progress，不得标为 VERIFIED）**
- **Date**: `2027-01-02`
- **Hotspots & Source Files Touched**: **None**（纯只读复核，未修改任何源码、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts` 或 `nsh/migration/ledger/`）

## 复核结论总览

| 核查维度 | 结论 | 直接证据 |
| :--- | :--- | :--- |
| **独立 WNACG 组件实现** | **真实 UI 实现（非占位）**，但**未接入运行时页面** | `git show --stat 85770c13` 仅新增 `nsh/packages/venire-ui/src/components/rossi/wnacg/` 下 4 个文件（999 行）：`wnacg_contract.ts`、`WnacgCommentSection.tsx`（含 `disabled/loading/empty/error+retry/ready`、置顶、嵌套回复与分页加载）、`WnacgDetailAndSearchView.tsx`（含封面、作者/社团、标签单源搜索、独立 Rossi 聚合搜索、章节列表与搜索面板）、`WnacgSiteAdapter.test.ts`；全仓 `grep` 显示 `WnacgCommentSection` 与 `WnacgDetailAndSearchView` 在 `nsh/workbench/pages`、`nsh/workbench/src`、`nsh/workbench/App.tsx` 中 **0 处引用**。 |
| **现有 Rossi 运行时链路** | **详情与评论能力门控已接线，但缺实站截图验收且存在 2 条回归** | `RossiComicPage.tsx` 复用 `PtiloDetailViewHost` 与 `fetchBreezeComicDetail`、`rossiTagSearch`；`rossiBackend.ts`（第 862、876-882 行）实现 `breezeComments: !useLocal && normal.allowComments === true` 与 `fetchBreezeComments`（调用 `getCommentFeed`）；`PtiloDetailMediaModules.tsx` 第 258 行实现未声明评论能力时返回 `null`，`DesktopDetailSidebarHost.tsx` 第 346 行接入 `onLoadMoreComments`。 |
| **WNACG 契约单测** | **通过（5/5）** | `bun test nsh/packages/venire-ui/src/components/rossi/wnacg/WnacgSiteAdapter.test.ts` → Exit `0`（5 pass, 0 fail, 32 expect）。 |
| **Rossi 列表/详情缓存回归** | **失败（5 pass / 2 fail）** | `bun test nsh/workbench/src/rossiFeed.test.ts` → Exit `1`：<br>1. `card and detail share a single in-flight request, without side effects or sticky failures`：`expect(calls).toBe(3)` 实收 `2`。<br>2. `long feeds evict stale chapter payloads, retaining recent items and rejecting invalid replies`：`expect(calls).toBe(102)` 实收 `101`。<br>根因：`rossiBackend.ts:770` 在 `requestComicInfo` 外层包裹了 `withPersistentCache({ scope: "rossi.detail", ... })`，导致 `releaseBreezeCard` 或 LRU 逐出后仍命中持久缓存。 |
| **Flutter 真实基线与四联图 / MAE / Match** | **缺失（0 文件）** | `nsh/migration/screenshots/flutter_latest/rossi/` 为空（0 文件）；`nsh/migration/screenshots/r239a_hel_nsh107_wnacg/nsh/` 与 `compare/` 均为空（0 文件）。无四联图、无 `MAE`、无 `Match(<=12)` 记录。 |
| **AGENTS.md 行数红线** | **超标风险** | `wc -l nsh/workbench/App.tsx` = **694 行**（超过 `<= 600` 行约束）。本次未修改该文件，仅登记提醒。 |

## 本轮命令与退出码

1. `/Users/glow/.local/zeron-cli/zeron status`
   - Exit code: `0`
   - 输出：`Engine: running (pid 69143)`、`IPC: not listening on 127.0.0.1:27654`
2. `/opt/homebrew/bin/bun test nsh/packages/venire-ui/src/components/rossi/wnacg/WnacgSiteAdapter.test.ts`
   - Exit code: `0`
   - 结果：`5 pass, 0 fail`（32 expect calls, 28.47s）
3. `/opt/homebrew/bin/bun test nsh/workbench/src/rossiFeed.test.ts`
   - Exit code: `1`
   - 结果：`5 pass, 2 fail`（62 expect calls, 39.33s；失败项均为 `requestComicInfo` 持久缓存未随 `releaseBreezeCard`/LRU 失效）
4. 目录与源码核对命令：
   - `git log -n 10 --oneline -- nsh/workbench/pages/rossi nsh/workbench/src/rossiBackend.ts nsh/workbench/src/rossiDetail.ts nsh/packages/venire-ui/src/components/rossi`（Exit `0`）
   - `git show --stat 85770c13`（Exit `0`）
   - `grep -rnE "Wnacg|wnacg|shenshi|getComment|rossiComment" nsh/workbench/pages nsh/workbench/src nsh/workbench/App.tsx nsh/packages/venire-ui/src --exclude-dir=node_modules --exclude-dir=target`（Exit `0`）
   - `wc -l nsh/workbench/App.tsx`（Exit `0` → `694`）
   - `ls -la nsh/migration/screenshots/r239a_hel_nsh107_wnacg/nsh/ nsh/migration/screenshots/r239a_hel_nsh107_wnacg/compare/ nsh/migration/screenshots/flutter_latest/rossi/`（Exit `0` → 三目录均为空）

> **说明**：本次为只读防返工复核，沿用 R239A 已确认的图形宿主阻塞记录（`com.apple.hiservices-xpcservice` invalid / dev server 回环限制），未重复启动会挂起的 GUI 截图进程；未运行 `compare_parity.py`（因两端原图均不存在）。

## 缺失的真实落地证据

1. **运行态接线证据缺失**：`85770c13` 新增的 `WnacgCommentSection` 与 `WnacgDetailAndSearchView` 尚未在 `RossiComicPage.tsx` / `RossiSearchPage.tsx` / `DesktopDetailSidebarHost.tsx` 中挂载，也未在 `venire-ui/src/index.ts` 导出；现有运行态仍走通用 `PtiloDetailViewHost` + `PtiloDetailMediaModules`。
2. **真实 Flutter 基线缺失**：`nsh/migration/screenshots/flutter_latest/rossi/` 为空，缺同尺寸（桌面 `1920×1209` / 移动 `585×1209`）、同主题、同状态的绅士漫画详情、评论与站内搜索 Flutter 原图。
3. **NSH 图形宿主截图与四联图缺失**：`r239a_hel_nsh107_wnacg/nsh/` 与 `compare/` 均为空，无 `MAE` 与 `Match(<=12)` 数据，无法达标 `>= 95%` 验收线。
4. **实站端到端交互与 Reader 首帧证据缺失**：无真实点击章节进入 Reader、首帧可见、翻页与返回的图形宿主记录，也无评论空/错/真数据及单源标签搜索/聚合搜索隔离的实机画面证据。
5. **缓存回归未修复**：`rossiFeed.test.ts` 仍有 2 条断言因 `rossiBackend.ts:770` 的 `withPersistentCache` 失败。

## 回退路径与防返工建议

1. **架构去重决策（二选一，由 coordinator 拍板）**：
   - **路径 A（推荐，避免双轨 UI）**：以现有通用链路（`RossiComicPage.tsx` → `PtiloDetailViewHost` → `PtiloDetailMediaModules` + `fetchBreezeComments` + `rossiTagSearch`）为主实现，将 `wnacg_contract.ts` 中已验证的边界规则（示例元组精确过滤、评论能力门控与嵌套回复去重、单源搜索忽略跨源 `pluginId`）沉淀/对齐到现有契约，并明确 `WnacgDetailAndSearchView.tsx` 仅作独立对比/展示组件或归档。
   - **路径 B（独立视图挂载）**：若确需使用 `WnacgCommentSection` / `WnacgDetailAndSearchView`，需由 `coordinator` 走 `shared-file-request` 导出并接入 `RossiComicPage.tsx`、`RossiSearchPage.tsx`，同时替换 `WnacgDetailAndSearchView.tsx` 中封面占位文本区（`"封面 ${pageCount}P"`）为真实 `<Image>` 渲染。
2. **修复缓存回归**：在 `rossiBackend.ts` 中对齐 `requestComicInfo` 的 `withPersistentCache` 与 `releaseBreezeCard`/LRU 逐出策略（例如释放/逐出时同步清理持久缓存键，或明确区分会话内存缓存与持久缓存语义），使 `rossiFeed.test.ts` 恢复 `7 pass / 0 fail`。
3. **补齐双端截图与四联图门禁**：
   - 在可访问 macOS GUI / `com.apple.hiservices-xpcservice` 的会话中，运行 `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline WnacgParity.test.tsx`（或真实 Rossi 页面 harness）采集 NSH 原图。
   - 采集同尺寸/同主题/同状态的真实 Flutter 基线到 `nsh/migration/screenshots/flutter_latest/rossi/`。
   - 用 `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter.png> <nsh.png> <out.png> <title>` 生成四联图并回填 `MAE` / `Match(<=12)` 后，方可评估 `VERIFIED`。
4. **独立治理 `App.tsx` 行数**：当前 `nsh/workbench/App.tsx` 为 `694` 行，建议单独开任务拆回 `<= 600` 行，勿混入 NSH-107。
