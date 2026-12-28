# R60 Handoff — `NSH-56` 搜索后端真实接线、静默回退清理与分页游标核查（V28-R60-NSH56-SEARCH-BACKEND-WIRE）

- **Task ID**: `NSH-56`（`backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`）
- **Card Metadata**: status=`To Do`, priority=`high`, dependencies=`["NSH-32", "NSH-49"]`, labels=`nsh, search, rust-backend, parity, p1`
- **Date**: `2026-12-28`
- **From**: `worker` (`V28-R60-NSH56-SEARCH-BACKEND-WIRE`)
- **To**: `coordinator`
- **Status**: `IMPL_COMPLETE / NOT_VERIFIED`（已完成 `searchBackend.ts` 与 `PtiloSearchBoardView.tsx` 的真实错误处理/空态/分页游标/历史持久化接线与静默回退清理；因沙盒无权访问 `/Users/glow/.nsh/bin` 与 `/Users/glow/.local/bin` 中的 `nsh` CLI，且四联图对比 `56.5%` / `68.8%` 低于 `95%`，不标为 `VERIFIED`）

---

## 1. 核查结论与本轮修复清单

### 1.1 `nsh/workbench/search/searchBackend.ts`（903L → **968L**，`<= 1000L`）

| 核查域 | 发现问题 | 本轮修复 |
| --- | --- | --- |
| 历史持久化报错 | `recordHistoryTerm()` 原先 `.catch(() => {})` 静默吞错且未校验 `isBackendAvailable()` | 新增 `HistoryMutationResult`（`{ ok: boolean; error?: string }`），补齐后端可用性检查并经 `formatSearchErrorMessage(err)` 返回真实错误 |
| 静默空词回退 | `executeWorksSearch()` Pixiv 分支原先 `query: effectiveQuery \|\| "オリジナル"`，空关键词时静默替换为硬编码日文词 | 移除 `"オリジナル"` 静默回退；`effectiveQuery` 为空时直接返回空结果并给出明确提示 `"请输入关键词或标签后再发起 Pixiv 搜索。"` |
| 分页游标透传 | `executeWorksSearch`、`executeArtistsSearch`、`executeNovelsSearch` 原先仅用 `Boolean(data?.nextCursor)` 判 `hasMore`，实际游标字符串被丢弃且未传回下一页请求 | 新增 `normalizeCursor()`；在三类结果类型补齐 `readonly nextCursor?: string \| null`，请求参数按非空透传 `cursor`，返回值保留真实 `nextCursor` |
| 分页重复写历史 | 翻页调用（`offset > 0` / `page > 1` / `cursor` 非空）也会再次触发 `recordHistoryTerm` | 新增可选 `recordHistory?: boolean`，默认仅首页（`offset === 0 && page === 1 && !cursor`）写历史并执行智能路由解析 |

### 1.2 `nsh/workbench/PtiloSearchBoardView.tsx`（849L → **856L**，`<= 1000L`）

| 核查域 | 发现问题 | 本轮修复 |
| --- | --- | --- |
| 静默假数据回退 | 当 `!isBackendAvailable().ok` 时仍回退到 `props.onSearchRemote`（经 `appBackendController.ts` → `ptiloBackend.ts:searchWorks` 使用 `FALLBACK_COVERS`） | 移除 `props.onSearchRemote` 静默回退分支；后端不可用时直接展示 `avail.error` |
| 错误信息归一化 | 5 处 `catch` 使用原始 `err instanceof Error ? err.message : String(err)`，绕过了 `formatSearchErrorMessage` | 统一替换为 `formatSearchErrorMessage(err)` |
| 历史变更未捕获错误 | `clearHistoryTerms`、`removeHistoryTerm`、`togglePinHistoryTerm` 均缺少 `.catch()`，失败时产生未处理 Promise 拒绝且不展示 `historyError` | 变更前先清空 `historyError`，并统一追加 `.catch((err) => historyError.set(formatSearchErrorMessage(err)))` |
| 分页游标与并发守卫 | 缺少 `nextCursor` 信号；`append = true` 无重复/终态守卫；翻页后也重复 `refreshHistory` | 新增 `nextCursor` 信号与 `presetsSeq` 竞态守卫；`runSearch` 增加 `if (append && (!hasMore() \|\| loadingMore() \|\| searching())) return;`；透传 `cursor` 与 `recordHistory: !append`；仅首页成功后刷新历史 |

---

## 2. 跨文件额外发现（未越界修改，供 `coordinator` 跟进）

- `nsh/workbench/src/ptiloBackend.ts:605`（`searchWorks`）：调用 `dispatchRpc("search.history.record", { query, provider })` 与 `catalog.gen.ts` 契约 `{ providerId, term, maxPerProvider }` 字段名不一致，且吞错（`.catch(() => {})`）并依赖 `fallbackCovers`。
- `nsh/workbench/PtiloSearchBoardView.tsx`：本轮保留既有 12 处深浅主题 hex 常量未做无关重构，后续可统一迁移到 `resolveSearchPalette()` / `useVenireExpressiveTheme()`。
- `nsh/workbench/search/searchBackend.ts`：当前已达 `968L`，后续再增逻辑需按职责拆分子模块（如 `searchHistory.ts` / `searchPresets.ts`）以维持 `<= 1000L` 红线。

---

## 3. 实测验证结果（命令、退出码、原图与四联图）

### 3.1 Zeron CLI 状态
- **命令**：`/Users/glow/.local/zeron-cli/zeron status`
- **退出码**：`0`
- **输出**：`Data dir: /Users/glow/.zeron` · `Mode: synced` · `Auth: signed in` · `Engine: running (pid 47117)` · `IPC: not listening on 127.0.0.1:27654`

### 3.2 静态断言与改动范围
- **静态断言脚本**（`python3` 核查 13 项修复与行数约束）：`exit_code: 0`（13/13 `PASS`）
  - `searchBackend.ts`: **968L**（`<= 1000L`）
  - `PtiloSearchBoardView.tsx`: **856L**（`<= 1000L`）
- **`git diff --stat`**（`exit_code: 0`）：
  - `nsh/workbench/PtiloSearchBoardView.tsx | 82 ++++++++++++-----------`
  - `nsh/workbench/search/searchBackend.ts | 115 ++++++++++++++++++++++++++-------`
  - `2 files changed, 134 insertions(+), 63 deletions(-)`
- 未执行 `git commit`，未修改 `App.tsx`、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

### 3.3 隔离四联对比图（`nsh/migration/tools/compare_parity.py`）
- **输出目录**：`nsh/migration/screenshots/r60_nsh56_search_wire/compare/`
- **退出码**：`0`

| 视图 | Flutter 基线原图 | NSH 原图 | 四联对比图 | MAE | Match(<=12) |
| --- | --- | --- | --- | ---: | ---: |
| Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` | `nsh/migration/screenshots/r60_nsh56_search_wire/compare/search_desktop_4panel.png` | `17.36` | `56.5%` |
| Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` | `nsh/migration/screenshots/r60_nsh56_search_wire/compare/search_mobile_4panel.png` | `17.65` | `68.8%` |

---

## 4. 阻塞与剩余步骤

1. **`nsh` CLI 不可访问**：本轮 shell 环境中 `which nsh` 无结果，`/Users/glow/.nsh/bin` 与 `/Users/glow/.local/bin` 返回 `Operation not permitted`，无法在本轮执行 `nsh check --offline` 与 `nsh test --offline search/`。
2. **Zeron IPC 未监听**：`zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`。
3. **视觉对齐未达 `>= 95%`**：桌面 `56.5%`、移动 `68.8%`（仍与 r52 复用既有静态截图一致），且缺少本轮修改后的最新实时渲染截图，不可标记 `VERIFIED`。
4. **待宿主机 / `coordinator` 补跑**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline search/
   ```
   并视需要修复 `nsh/workbench/src/ptiloBackend.ts:605` 的 `search.history.record` 参数契约与 `FALLBACK_COVERS` 回退。
