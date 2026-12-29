# Handoff: `[V28-R64-NSH48-LIBRARY-REAL-DATA]`

- **任务**: 排查 `nsh/workbench/pages/PtiloLibraryPage.tsx` 的 `DEFAULT_BOOKMARKS` 等静态兜底，增加真实后端加载态/空态/错误态切换（仅在显式 fixture 预览模式使用样例数据），补齐单元测试
- **状态**: `PARTIAL`（源码门控、加载态/空态/错误态 UI、单元测试及静态审计已完成；当前沙箱对 `/Users/glow/.nsh/bin/nsh` 无执行权限报 `Operation not permitted` (exit 126)，且 Zeron IPC 未监听 `127.0.0.1:27654`，缺动态 `nsh test` / `nsh check` 实跑与桌面/移动端四联图，故未标 `VERIFIED`）
- **Git 提交**: 未执行 `git commit`
- **红线核对**: 未修改 `vendor/`；`nsh/workbench/App.tsx` 保持 434 行（`<= 600`）；`nsh/workbench/pages/PtiloLibraryPage.tsx` 999 行（`<= 1000`）；继续复用 `nsh-m3 0.3.3` + `nsh-base`（`Card`、`CircularProgressIndicator`、`Button`、`Icon`）

## 1. 排查与改动清单

1. `nsh/workbench/pages/ptilo_library_page_fixtures.tsx`（+8 行）
   - 新增 `EMPTY_MIRROR_STATS`（`status: "IDLE"`, `totalCount: 0`, `lastSyncedText: "未同步"`, `onlineCount: 0`, `crossSourceCount: 0`）。
2. `nsh/workbench/pages/PtiloLibraryPage.tsx`（999 行，88 行增删改）
   - 导出 `LibraryLoadState = "idle" | "loading" | "ready" | "error"`。
   - 在 `PtiloLibraryPageProps` 新增：
     - `useFixtures?: boolean`（默认 `false`，仅显式传 `true` 时启用样例数据预览）
     - `loadState?: LibraryLoadState`
     - `errorMessage?: string | null`
     - `onRetry?: (section: LibrarySectionId) => void`
   - 门控全部静态兜底（无未门控 `DEFAULT_*` 引用）：
     - `mirrorStats`: `props.mirrorStats ?? (useFixtures() ? DEFAULT_MIRROR_STATS : EMPTY_MIRROR_STATS)`
     - `highlightedId`: `props.initialHighlightedId ?? (useFixtures() ? DEFAULT_BOOKMARKS[3].id : null)`
     - `localKeptIds`: `useFixtures() ? ["illust:12400101", "illust:12400104"] : []`
     - `customFolders`: `props.curationFolders ?? (useFixtures() ? DEFAULT_FOLDERS : [])`
     - `localHistory`: `props.historyItems ?? (useFixtures() ? DEFAULT_HISTORY : [])`
     - `localSiteTags`: `props.siteTags ?? (useFixtures() ? DEFAULT_SITE_TAGS : [])`
     - `sourceBookmarks`: 公开/私密均受 `useFixtures()` 门控
     - `keepWorks`: 未传 `keepItems` 时仅对 `props.bookmarks`（或显式 `useFixtures()` 时的 `DEFAULT_BOOKMARKS`）过滤
   - `mirrorStatusText()` 增加 `IDLE` -> `"未同步"` 分支。
   - `renderMasonryGrid()` 空态提示区分「有筛选条件」与「后端暂无数据」。
   - `<Scroll>` 主体接入 `loadState === "loading"` / `"error"` 分支切换，复用 `renderBackendStateCard`。
3. `nsh/workbench/pages/ptilo_library_page_sections.tsx`（726 行，136 行增删改）
   - 引入 `CircularProgressIndicator`（`nsh-m3`），新增并导出 `renderBackendStateCard("loading" | "error")`，包含 `testID="lib-state-loading"` / `"lib-state-error"` / `"lib-state-retry-btn"`，重试回调走 `props.onRetry ?? props.onRefresh`。
   - `renderCurationSection()` 中 `DEFAULT_GROUPS` 门控在 `props.useFixtures === true` 之下。
   - `folders.length === 0` 时渲染 `testID="lib-curation-empty-card"` 空态卡片，不再渲染空白区域。
4. `nsh/workbench/PtiloLibraryRealData.test.tsx`（新建）
   - 覆盖默认无 fixture 下 4 个列表分区均渲染空态且不出现 `DEFAULT_BOOKMARKS`（`illust:12400101`）
   - 覆盖显式 `useFixtures={true}` 预览模式渲染样例数据
   - 覆盖 `loadState="loading"` 渲染 `lib-state-loading`
   - 覆盖 `loadState="error"` 渲染 `lib-state-error` 且点击重试触发 `onRetry`（含当前分区 ID）与回退 `onRefresh`
   - 覆盖 `useFixtures={false}` + 真实后端 props 正常渲染

## 2. 验证命令与结果

| 命令 | 退出码 | 结果 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 47117), IPC `not listening on 127.0.0.1:27654` |
| `python3` 静态审计（扫描 `PtiloLibraryPage.tsx` 与 `ptilo_library_page_sections.tsx` 未门控 `DEFAULT_*` 引用及行数） | `0` | `Ungated DEFAULT_ references: []`, `PtiloLibraryPage.tsx: 999 lines`, `ptilo_library_page_sections.tsx: 726 lines`, `App.tsx: 434 lines`, `STATIC_AUDIT: PASS` |
| `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target /Users/glow/.nsh/bin/nsh test --offline PtiloLibraryRealData.test.tsx PtiloLibraryButtons.test.tsx` | `126` | 阻塞：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未关联 `/Users/glow/.nsh/bin`） |
| `/Users/glow/.nsh/bin/nsh check --offline` | `126` | 阻塞：`/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱未关联 `/Users/glow/.nsh/bin`） |
| `git status --short && git diff --stat` | `0` | 仅改动上述 3 个文件并新建 1 个单测文件，未改动 `vendor/` 与 `App.tsx` |

## 3. 剩余步骤（待宿主终端补跑）

1. 在宿主终端执行类型检查与单元测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh check --offline
   CARGO_TARGET_DIR=/Volumes/BOX/nsh-target nsh test --offline PtiloLibraryRealData.test.tsx PtiloLibraryButtons.test.tsx
   ```
2. 待 `AppWorkspacePages.tsx` 接入真实 `bookmark.list` / `curation` / `history` / `keep` / `siteTags` Crux/RPC 状态源后，将 `loadState`、`errorMessage` 与对应数据集传入 `<PtiloLibraryPage />`。
3. 采集桌面（`1920×1209`）与移动端（`585×1209`）真实 Flutter 与 NSH 截图，并用 `nsh/migration/tools/compare_parity.py` 生成四联图补齐 `MAE` 与 `Match(<=12)` 后再标 `VERIFIED`。
