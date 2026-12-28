# Handoff: V28-FIX-APP-ROUTING-R1 (`nsh/workbench/App.tsx` 路由与侧栏修复)

- **From**: `worker` (sole write owner of `nsh/workbench/App.tsx`)
- **To**: `coordinator`
- **Date**: 2026-12-28 12:29
- **Commit**: 未提交（遵循禁止 `git commit` 要求）

## 改动文件（仅限授权写域）

1. `nsh/workbench/App.tsx`
2. `nsh/workbench/App.test.tsx`

未触碰 `PtiloSearchBoardView.tsx`、`pages/*.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 根因与修复内容

1. **首页/未知 tab 回退老合并单网格**
   - 根因：`initialTab`、`bootOriginalRustBackend` 的 `startupTab`、`handleSelectNav(id)`、`handleSwitchWorkspace` 均未归一化；且桌面与移动 shell 虽在 `topTabs()` / `toFeedTabKey()` 中包含 `"ranking"`，但渲染分支缺少 `"ranking"` 分支，导致 `"ranking"`、`"home"`、`""` 或任何未知 tab ID 直接落入 `else` 分支的老合并单网格（`热度标签` + `当前最热`）。
   - 修复：新增 `normalizeNavId(raw)`，仅放行 `"recommend" | "discover" | "following" | "library" | "me" | "settings" | "search" | "wulfperl"`，其余（含 `"home"`、`"ranking"`、`""`、未知值）统一归一化至 `"recommend"`。并在 `initialTab`、`bootOriginalRustBackend`、`handleSelectNav`、`handleSwitchWorkspace` 四处全部接入。同时将移动端与桌面端两个 `else` 兜底分支替换为 `renderRecommendWorkspace(true)` / `renderRecommendWorkspace(false)`，彻底锁定不可落回老合并单网格。
2. **点「搜索」时侧栏被替换成旧 `PtiloExpressiveSlimRail` / 移动端误隐藏 `VenireEnergyFloatingDock`**
   - 修复：桌面端移除 `selectedNav() === "search" ? <PtiloExpressiveSlimRail ... /> : (...)` 切换逻辑，搜索态下始终保持 `<VenireSidebar>` + `<VenireSidebarWorkspaceBubbles>`。
   - 修复：移动端移除 `selectedNav() !== "search" ? <VenireEnergyFloatingDock ... /> : null` 限制，搜索态下保留 `<VenireEnergyFloatingDock>`，并为移动端搜索容器补充 `pb-[88px]` 避免底栏遮挡。
3. **`App.tsx:1310` TS2322 glyph 类型错误**
   - 修复：从 `../packages/site-shell/src/shell/ptilo_top_bar_editor` 引入 `type PtiloTopBarEditorActionMeta`，将 `TOP_CUSTOMIZER_ACTION_METAS` 显式标注为 `readonly PtiloTopBarEditorActionMeta[]`，消除 `glyph: string` 不可赋值给 `ChromeGlyphName` 的报错。
4. **`nsh/workbench/App.test.tsx` 回归断言**
   - 桌面与移动端首页断言不包含 `"当前最热"` / `"热度标签"`（确保停留在新独立页面而非老合并单网格）。
   - 桌面切「搜索」后断言保留 `"工作区气泡 (3)"`、`"推荐"`、`"发现"`，并验证切回推荐后不落回老合并单网格。
   - 移动切「搜索」后断言仍包含 `"PX"`（`VenireEnergyFloatingDock` 保持可见）。

## 验证命令与退出码

- `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 `App.tsx|App.test.tsx`）：**exit 0**，`ZERO_APP_ERRORS`（全仓其余报错为既有 `nsh-m3/icons/rounded` 与 `GlyphShowcase` 问题，不在本轮写域内）。
- `/Users/glow/.local/zeron-cli/zeron status`：**exit 0**，Engine 运行中（`pid 47117`，`127.0.0.1:27654`）。
- Zeron MCP `run_command` 执行 `RUSTFLAGS='' CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos App.test.tsx`：**超时（`exitCode: null`, `timedOut: true`, `durationMs: 120016`）**，输出停在 `Building 4 Rust crates…`。

## 阻塞与剩余步骤

- **阻塞**：Zeron MCP 单次 `run_command` 硬超时为 120 秒；当前 `nsh/workbench` 刚锁定 `nsh-m3@0.3.3`，首次编译 4 个 Rust crate 耗时超过 120 秒，因此无法在单次 Zeron MCP 调用内跑完 `nsh test --offline --target macos App.test.tsx`。
- **建议下一步**：在本机终端或无 120s 硬超时的 runner 中先预热编译一次 `nsh build --offline`（`RUSTFLAGS='' CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`），完成后再复跑 `nsh test --offline --target macos App.test.tsx` 完成运行态截图与断言闭环。
