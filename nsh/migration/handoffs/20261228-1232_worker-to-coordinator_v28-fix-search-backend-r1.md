# V28-FIX-SEARCH-BACKEND-R1 Handoff

- **Time**: 2026-12-28 12:32 PST
- **Task**: `[V28-FIX-SEARCH-BACKEND-R1]` 清除 `PtiloSearchBoardView.tsx` 中的模拟占位数据并接入真实 Venire Rust 后端 RPC
- **Status**: `PARTIAL`（代码改造、模块拆分、`nsh-m3@0.3.3` 复用与 `nsh build --offline` 已完成，全部搜索文件 0 TS 错误；`nsh check --offline` 因既有无关文件 `GlyphShowcase.{tsx,test.tsx}` 报 3 处类型错误；`nsh test --offline --target macos --headless App.test.tsx` 在 Zeron MCP 端超时未拿到退出码）

## 1. 审计发现（原 1532 行 `PtiloSearchBoardView.tsx`）

1. **硬编码模拟预设与历史**：
   - `PRESET_GROUPS`（白面鸮、佩丽卡、玻璃花房、厚涂等 7 条写死预设）直接作为初始状态。
   - `INITIAL_HISTORY_GROUPS`（8 条写死搜索历史）直接作为初始状态。
   - 原逻辑用 `runProcess("sqlite3", ...)` 静默读取本地 DB，失败或为空时 `.catch(() => {})` 无提示回退到上述假数据。
2. **结果区静默回退推荐流**：
   - `filteredArtworks()` 在 `remoteResults() === null`、搜索报错或结果为空时，静默返回 `props.artworks()`（无关推荐/演示流）。
   - `props.onSearchRemote` 缺失时未显示未接入提示。
3. **参数错误与未接入控件**：
   - `src/ptiloBackend.ts` 中 `search.history.record` 误传 `{ query, provider }`，而 Rust 引擎 `source_and_search.rs:321` 实际读取 `{ providerId, term, maxPerProvider }`（已在 `search/searchBackend.ts` 中修正）。
   - `headerMode === "local"` 未调用 `local_ranking.list`。
   - `categoryTab`（画师/小说）未接入 `search.users` / `search.novels`。
   - `filterSort` / `usersTier` / `aiMode` / `r18Mode` / `inputModeIdx` 未透传到 Rust RPC。
   - 无分页状态（`offset` / `page` / 「加载更多」）。
   - 切换图源 `SOURCE_OPTIONS` 或媒体筛选 `MEDIA_PILLS` 不刷新历史、不重发检索。

## 2. 改动文件与行数（全部 `<= 1000` 行）

| 文件 | 行数 | 说明 |
|---|---:|---|
| `nsh/workbench/PtiloSearchBoardView.tsx` | 850 | 主看板视图（从 1532 行拆分）：移除全部假预设/假历史与 `props.artworks()` 回退；保留 `PtiloSearchBoardViewProps` 向后兼容（未改 `App.tsx`）；复用锁定 `nsh-m3@0.3.3` 的 `SearchBar`、`Button`、`Chip`。 |
| `nsh/workbench/search/searchBackend.ts` | 633 | 真实 Rust RPC 适配器：接入 `search.illustrations`、`booru.search` / `booru.popular`、`search.users`、`search.novels`、`search.parse_smart_route`、`search.presets.list`、`search.history.{list,record,remove,pin_toggle,clear}`、`local_ranking.list`。对缺失能力（如 Booru 图源的画师/小说检索）返回显式 `unsupported` 提示。 |
| `nsh/workbench/search/SearchResultsPane.tsx` | 252 | 搜索结果面板（作品/画师/小说、智能直达路由提示、加载态 `CircularProgressIndicator`、错误/空态与分页「加载更多」）。 |
| `nsh/workbench/search/SearchFilterDialog.tsx` | 134 | 基于 `nsh-m3` 的 `Dialog`、`Chip`、`Button` 实现的高级筛选弹窗。 |
| `nsh/workbench/search/SearchIcons.tsx` | 224 | 独立精简 Canvas 图标组件（修复为 NSH 的 `draw(ctx, sz)` API）。 |

**禁改边界核验**：未修改 `App.tsx`、`pages/*.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 3. 验证命令与退出码（`glow-air`）

- `nsh check --offline`：
  - `exitCode`: `1`（Native 检查全部通过：`venire-ptilo-native`、`venire-skwir-native`、`venire-wulfperl-native`）
  - 我方 5 个搜索文件：**0 个 TS 错误**。
  - 仅剩既有无关文件报错：`GlyphShowcase.test.tsx(5,69)`, `GlyphShowcase.test.tsx(5,78)`, `GlyphShowcase.tsx(56,69)`。
- `nsh build --offline`：
  - `exitCode`: `0`
  - 输出：`✓ Built App.tsx into .nsh/out (1.0 MB js, 3.8 MB bytecode, 4 assets, 503ms)`（同上 3 处既有警告）。
- `nsh test --offline --target macos --headless App.test.tsx`：
  - Zeron MCP 调用返回 `CLIENT_TIMEOUT`（未拿到最终退出码）。

## 4. 阻塞与后续步骤

1. **既有无关类型错误**：`GlyphShowcase.tsx` / `GlyphShowcase.test.tsx` 需由对应归属任务修复后，`nsh check --offline` 方可全绿退出 `0`。
2. **Headless E2E 复测**：建议在独立终端重跑 `nsh test --offline --target macos --headless App.test.tsx`（含桌面/移动截图）以核实实时渲染与交互。
3. **`src/ptiloBackend.ts` 既有参数**：本次未修改共享 `src/ptiloBackend.ts`，仅在搜索专属 `search/searchBackend.ts` 修正 `search.history.record` 参数为 `{ providerId, term, maxPerProvider }`；后续可同步修复 `src/ptiloBackend.ts` 中 `searchWorks()` 的历史记录参数。
