---
id: 20261228-r64_nsh56-search-error
from: r64-nsh56-search-error
to: coordinator
task: NSH-56
type: handoff
status: open
created: 2026-12-28 06:15
---

## 摘要

已处理 `nsh/workbench/PtiloSearchBoardView.tsx:227` 的 `Rust 后端未接入` 降级分支，并将错误分类与离线提示文案抽离到独立纯函数模块 `nsh/workbench/search/searchErrorHelpers.ts`，完善了搜索看板离线态横幅、预设/历史读取失败重试按钮、`SearchResultsPane` 分类错误与离线重试卡片，以及对应单测与 harness 用例。未执行 `git commit`，未改动 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`vendor/`、`flutter/`。

## 本轮改动内容

1. **错误分类与离线降级文案抽离（`nsh/workbench/search/searchErrorHelpers.ts`）**
   - 新增 `SearchErrorKind`、`SearchErrorPresentation`、`resolveBackendUnavailableMessage()`、`classifySearchError()`。
   - 识别 `backend_unavailable`、`network`、`timeout`、`rate_limit`、`auth`、`empty_preset`、`generic` 七类错误，离线态显式提示“已禁用占位数据回退”，并给出对应重试按钮文案（如 `重新检测并重试`、`刷新预设并重试`、`稍后重试`）。
   - 迁移 `formatSearchErrorMessage()` 至该模块并由 `searchBackend.ts` 原样 re-export，保证 `searchBackend.ts` 行数保持在 1000 行红线以内（958 行）。
2. **`PtiloSearchBoardView.tsx` 降级分支与离线交互提示**
   - 第 227 行 `!avail.ok` 分支改为同步更新 `backendStatus` 并使用 `resolveBackendUnavailableMessage(avail.error)` 输出可操作离线提示；后端可用时写回 `{ ok: true }`。
   - 初始化时若 `backendStatus().ok === false`，避免无意义的预设/历史 RPC 报错。
   - 新增 `recheckBackendAndRefresh()` 并接入看板顶部离线提示 `Card`（`testID="search-board-offline-banner"`，复用 `nsh-m3@0.3.3` `Card` / `Button`）及 `SearchResultsPane` 的 `onRefresh`。
   - 为搜索预设与搜索历史错误态补充行内 `重试` 按钮。
3. **`SearchResultsPane.tsx` 分类错误与离线重试卡片**
   - 错误态接入 `classifySearchError()`，使用 `search-error-card-${errInfo.kind}` 作为 `testID`。
   - 离线态使用 `cookie7Sided` + `secondaryContainer` 视觉区分于普通错误（`burst` + `errorContainer`），展示 `不会展示占位或模拟搜索结果` 说明及上下文重试文案。
4. **单测与 Harness 覆盖**
   - `nsh/workbench/search/searchFilterAndError.test.ts`：补充 `resolveBackendUnavailableMessage` 与 `classifySearchError` 全 7 类分支断言。
   - `nsh/workbench/search/SearchResultsPaneTestHarness.tsx`：新增 `offline` 模式与 `id:mode-offline` 切换按钮。
   - `nsh/workbench/search/SearchResultsPane.test.tsx`：校验 `Rust 后端未接入（离线模式）`、`重新检测并重试`、禁用占位回退提示、回调计数及切换回空态后的恢复。

## 实测与验收证据

- **文件行数核对（`wc -l`，退出码 `0`）**：
  - `nsh/workbench/PtiloSearchBoardView.tsx`: 926 行（<= 1000）
  - `nsh/workbench/search/searchBackend.ts`: 958 行（<= 1000）
  - `nsh/workbench/search/searchErrorHelpers.ts`: 164 行（<= 1000）
  - `nsh/workbench/search/SearchResultsPane.tsx`: 428 行（<= 1000）
  - `nsh/workbench/search/searchFilterAndError.test.ts`: 127 行
  - `nsh/workbench/search/SearchResultsPane.test.tsx`: 89 行
  - `nsh/workbench/search/SearchResultsPaneTestHarness.tsx`: 206 行
- **Git 状态（`git status --short -- nsh/workbench/PtiloSearchBoardView.tsx nsh/workbench/search/`，退出码 `0`）**：
  - `M nsh/workbench/PtiloSearchBoardView.tsx`
  - `M nsh/workbench/search/SearchResultsPane.test.tsx`
  - `M nsh/workbench/search/SearchResultsPane.tsx`
  - `M nsh/workbench/search/SearchResultsPaneTestHarness.tsx`
  - `M nsh/workbench/search/searchBackend.ts`
  - `M nsh/workbench/search/searchFilterAndError.test.ts`
  - `?? nsh/workbench/search/searchErrorHelpers.ts`
- **阻塞与未验证项（不得标为 `VERIFIED`）**：
  - `/Users/glow/.local/zeron-cli/zeron status`：退出码 `126`，`/bin/sh: /Users/glow/.local/zeron-cli/zeron: Operation not permitted`（会话沙盒拒绝访问 `/Users/glow/.local/zeron-cli`）。
  - `export PATH="/Users/glow/.nsh/bin:/opt/homebrew/opt/rustup/bin:$PATH" && nsh check --offline`：退出码 `127`，`/bin/sh: nsh: command not found`（`ls -la /Users/glow/.nsh/bin /Users/glow/.local/bin` 均为 `Operation not permitted`）。
  - 因此本轮**未执行** `nsh check --offline`、`nsh test` 与 4-panel 截图对比（`compare_parity.py`），当前状态记为 **代码已完成、待无沙盒/Zeron 环境复核（PENDING_VERIFICATION）**。

## 涉及改动文件

- `nsh/workbench/PtiloSearchBoardView.tsx`
- `nsh/workbench/search/searchBackend.ts`
- `nsh/workbench/search/searchErrorHelpers.ts`（新增）
- `nsh/workbench/search/SearchResultsPane.tsx`
- `nsh/workbench/search/SearchResultsPaneTestHarness.tsx`
- `nsh/workbench/search/SearchResultsPane.test.tsx`
- `nsh/workbench/search/searchFilterAndError.test.ts`
- `nsh/migration/handoffs/20261228-r64_nsh56-search-error.md`（新增）

## 需要协调者/后续环境补跑的事项

- [ ] 在可访问 `/Users/glow/.nsh/bin` 与 `/Users/glow/.local/zeron-cli/zeron` 的终端执行 `nsh check --offline`。
- [ ] 执行搜索单测：`nsh test search/searchFilterAndError.test.ts search/SearchResultsPane.test.tsx`。
- [ ] 如需视觉门禁，补采离线降级态与错误态截图并运行 `nsh/migration/tools/compare_parity.py` 生成四联图。
