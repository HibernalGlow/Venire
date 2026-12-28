# R52 Handoff — `NSH-56` 搜索功能闭环核对、补全与 Rust RPC 直连（V28-NEW-NSH56-SEARCH-PARITY-R52）

- **Task ID**: `NSH-56`（`backlog/tasks/nsh-56 - 搜索功能完整闭环复原-分组-历史-预设-时间线-多站点方言.md`）
- **Card Metadata**: status=`To Do`, priority=`high`, dependencies=`["NSH-32", "NSH-49"]`, labels=`nsh, search, rust-backend, parity, p1`
- **Date**: `2026-12-28`
- **From**: `worker` (`V28-NEW-NSH56-SEARCH-PARITY-R52`)
- **To**: `coordinator`
- **Status**: `IMPL_COMPLETE / NOT_VERIFIED`（已完成 `search_workspace/` 清零核查、Rust RPC 缺口补齐、单测补充与隔离四联图采集；因本机未找到 `nsh` CLI 且视觉一致性低于 `95%`，不标记 `VERIFIED`）

---

## 1. 约束与边界检查

| 约束 | 状态 |
| --- | --- |
| 不改 `App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` | ✅ 确认未修改 |
| 不改 `vendor/`、`flutter/` | ✅ 确认未修改 |
| 不执行 `git commit` | ✅ 确认未执行 |
| UI 沉淀 `nsh/packages/venire-ui/`（复用 `nsh-m3 0.3.3` + `nsh-base`） | ✅ `search_workspace/` 56 文件零硬编码 hex、零 `<svg>`、零 `numberOfLines` |
| 单文件行数 `<= 1000` | ✅ `searchBackend.ts` 903L；`searchClosure.test.ts` 88L |
| 不翻阅或输出 `/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 私密数据 | ✅ 仅执行官方 `zeron status` |

---

## 2. `search_workspace/` `.gen.tsx` 清理与静态卫生审计

- **`.gen.tsx` 清零核验**：`nsh/packages/venire-ui/src/components/search_workspace/` 下 9 个历史 `.gen.tsx` 及 batch2 15 个 `.gen.tsx` 均已在此前轮次（R45/R46/R48）重写并重命名为 `.tsx`。当前全目录实测：`GEN=0`。
- **静态审计输出**（`exit_code: 0`）：
  `FILES=56 GEN=0 HEX=0 SVG=0 NOL=0 OVER_1000=0`
- **全仓剩余 `.gen.tsx`**：33 个（位于 `settings/`、`detail/`、`shaft_rank_cards/`、`dialogs/iqdb/`，不在 `NSH-56` 认领范围内）。

---

## 3. 全链路功能闭环核对与缺口修复

对照 `nsh/workbench/src/ptilo/catalog.gen.ts` 暴露的 22 个 `search.*` Rust RPC 接口，逐项核对 `nsh/workbench/search/` 与 `nsh/packages/venire-ui/src/components/search_workspace/`：

| 能力域 | 核对结果 | 本轮处理 |
| --- | --- | --- |
| 关键词搜索与多站点方言（Pixiv / Danbooru / Gelbooru / Yande.re / Konachan） | 已直连 `search.illustrations`、`booru.search`、`booru.popular`、`local_ranking.list` | 保留既有实现与竞态守卫（`createSearchRequestGuard`） |
| 智能路由（URL / 前缀 / `#标签` / 纯数字） | `PtiloSearchSmartRouter.ts` + Rust `search.parse_smart_route` 已对齐 | 新增 `searchClosure.test.ts` 覆盖前缀/标签/纯数字与芯片去重 |
| 补全联想（`search.autocomplete`）与热搜标签（`search.trending_tags`） | **缺口**：`searchBackend.ts` 未封装 | ✅ 已补齐 `fetchSearchAutocomplete()`、`loadTrendingTags()` 与 `normalizeTagList()`，零假数据兜底 |
| 搜索历史（list/record/remove/pin_toggle/clear） | 已全部直连 `search.history.*` | 保留既有实现 |
| 搜索预设（list/save/delete/reorder/mark_read） | **缺口**：原仅接入 `search.presets.list` | ✅ 已补齐 `saveSearchPreset()`、`deleteSearchPreset()`、`reorderSearchPresets()`、`markSearchPresetRead()` 及空参数守卫 |
| 本地 V3 筛选（`search.filter_v3_local`） | **缺口**：原仅在 `searchBackend.ts` 客户端做 `minBookmarks` 过滤 | ✅ 已补齐 `filterWorksLocalV3()` 直连 Rust `search.filter_v3_local`（空数组短路） |
| 标签分类分组 / 时间线 / 画师作用域 / 分页游标 | `PtiloSearchCategoryGroupedWrap.tsx`、`PtiloSearchTimelineView.tsx`、`PtiloSearchArtistScopeBar.tsx`、`SearchResultsPane.tsx` 均已为 `.tsx` | 保留既有节流与末页提示契约 |

### 本轮修改 / 新增文件

1. **修改** `nsh/workbench/search/searchBackend.ts`（740L → **903L**）：新增 `AutocompleteTagItem`、`TagListLoadResult`、`PresetMutationResult`、`SaveSearchPresetInput`、`normalizeTagList`、`fetchSearchAutocomplete`、`loadTrendingTags`、`saveSearchPreset`、`deleteSearchPreset`、`reorderSearchPresets`、`markSearchPresetRead`、`filterWorksLocalV3`。
2. **新增** `nsh/workbench/search/searchClosure.test.ts`（**88L**）：覆盖 `parsePtiloSmartRoute`、`resolvePtiloSmartSuggestions`、`chipsFromSearchQuery`、`commitDraftIntoChips`、`searchTypeSupportsTagChips`、`searchTypePlaceholderForMode` 及补全/预设 CRUD/本地 V3 筛选空输入守卫。

---

## 4. 实测验证结果（命令、退出码、四联图与指标）

### 4.1 Zeron CLI 状态
- **命令**：`/Users/glow/.local/zeron-cli/zeron status`
- **退出码**：`0`
- **输出**：`Data dir: /Users/glow/.zeron` · `Mode: synced` · `Engine: running (pid 47117)` · `IPC: listening on 127.0.0.1:27654`
- **工具调用备注**：`/Users/glow/.local/zeron-cli/zeron tool list` 返回 `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`。

### 4.2 静态门禁与文件检查
- `python3` 静态审计（`search_workspace/`）：`exit_code: 0`，`FILES=56 GEN=0 HEX=0 SVG=0 NOL=0 OVER_1000=0`
- `wc -l`：`searchBackend.ts` 903L、`searchClosure.test.ts` 88L

### 4.3 隔离四联对比图（`nsh/migration/tools/compare_parity.py`）
- **输出目录**：`nsh/migration/screenshots/r52_nsh56_search_parity/compare/`
- **退出码**：`0`

| 视图 | Flutter 基线原图 | NSH 原图 | 四联对比图 | MAE | Match(<=12) |
| --- | --- | --- | --- | ---: | ---: |
| Desktop | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` | `nsh/migration/screenshots/r52_nsh56_search_parity/compare/search_desktop_4panel.png` | `17.36` | `56.5%` |
| Mobile | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` | `nsh/migration/screenshots/r52_nsh56_search_parity/compare/search_mobile_4panel.png` | `17.65` | `68.8%` |

---

## 5. 阻塞与剩余步骤（待 `coordinator` / 宿主机补跑）

1. **`nsh` CLI 缺失**：本机 `/Users/glow/.local/bin`、`/opt/homebrew/bin`、`/Users/glow/.nsh/bin`、`/Users/glow/.cargo/bin` 均未找到 `nsh` 可执行文件，无法直接运行 `nsh check --offline` 与 `nsh test --offline`（含新增的 `searchClosure.test.ts`）。
2. **`PtiloSearchBoardView.tsx` 硬编码色值**：仍保留 12 处深浅主题 hex 常量，后续可迁移至 `resolveSearchPalette()` / `useVenireExpressiveTheme()`。
3. **视觉对齐未达标（`56.5%` / `68.8%` vs `>= 95%`）**：与 `flutter_latest/ptilo/{desktop,mobile}/tab-search.png` 同尺寸对比仍存在差异，且 `NSH-49` 依赖项（`venire_timeline_core` 与 Rust 透明游标 `next_cursor`）尚未完全落地，需在具备 `nsh` CLI 与最新实时截图后复核，方可标为 `VERIFIED`。
4. **待执行命令**：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh check --offline && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target nsh test --offline search/
   ```
