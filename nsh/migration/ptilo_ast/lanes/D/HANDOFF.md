# Lane D (`search_workspace`) 交接记录

## 1. 范围与写边界核对

- **负责域**：`nsh/packages/venire-ui/src/components/search_workspace/`（31 个 Dart 源文件，按 `out/agent-files.json` 筛选 `group == "D"`）
- **严格只读边界**：
  - 未修改图片详情完整调用链（`detail/`、只读引用 `getDetailScheme` / `detailHexAlpha` / `VenireDetailScheme`）
  - 未修改公共出口（`search_workspace/index.ts`、`venire-ui/src/index.ts`）
  - 未修改生成器（`emit.dart`、`bulk_emit.py`、`grouping.dart`）、`.gen.tsx`、工作台宿主（`nsh/workbench/`）或其他分组文件
  - 未执行 `git commit`

## 2. 本轮完成与改动清单

### 新增独立适配器与模型（位于 `search_workspace/`）

| 源 Dart 文件 | 目标 TSX / TS 文件 | 覆盖组件 / 能力 |
|---|---|---|
| `vendor/ptilo/flutter/lib/features/search/ptilo_search_smart_router.dart` | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSmartRouter.ts` | `parsePtiloSmartRoute`, `resolvePtiloSmartSuggestions`, `searchTypeSupportsTagChips`, `searchTypePlaceholderForMode`, `chipsFromSearchQuery`, `commitDraftIntoChips` |
| `vendor/ptilo/flutter/lib/features/search/ptilo_search_grouping_widgets.dart` (`L33-L135`, `L467-L573`) + `ptilo_search_board_widgets.dart` (`L647-L887`) | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchHistoryAdapters.tsx` | `ptiloSortTagCategories`, `ptiloGroupSearchItemsByCategory`, `ptiloHasCategorizedSearchGroups`, `ptiloGroupSearchItemsByTimeline`, `PtiloSearchHistoryPill`（4 态色板 + 置顶/移除事件隔离）, `PtiloSearchHistoryCardAdapter`（**直接复用已生成的** `PtiloSearchHeaderTogglePill.gen`, `PtiloSearchMiniDockPill.gen`, `PtiloSearchCategoryGroupedWrap.gen` / `PtiloSearchCategoryGroupHeader.gen`, `PtiloSearchTimelineView.gen` / `_TimelineBucketSection.gen`） |
| `vendor/ptilo/flutter/lib/features/search/ptilo_search_type_controls.dart` (`L83-L190`) + `ptilo_search_scope_controls.dart` (`L203-L236`) | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchControlsAdapters.tsx` | `PtiloSmartSuggestionCapsule`（`_SmartSuggestionCapsule`）, `PtiloSearchModeTabs`（作品 / 画师 / 小说）, `PtiloSearchWarningsBanner`（空态折叠 + 最多 3 条截断） |

### 修复既有 `search_workspace/` 手写适配器（100% 向后兼容 `SearchWorkspaceShowcase.tsx`）

| 源 Dart 文件 | 目标 TSX 文件 | 差异定位与修复要点 |
|---|---|---|
| `ptilo_search_bar_and_controls.dart` (`PtiloSearchBar`, L26-L994) | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchBar.tsx` | 1. 静态 `<Text>` 改为真实 `<Input testID="ptilo_search_input" maxLength={256} returnKeyType="search">`<br>2. 接通 `onDraftChanged` 与 `onQueryChange`；清空至 `""` 按 Dart L697 触发 `onClear()` 而非 `onDraftChanged("")`<br>3. 补齐缺失的 `smartSuggestions` + `onSelectSmartSuggestion`（渲染 `PtiloSmartSuggestionCapsule` 横排）<br>4. 兼容 `onSearchTypeChange` 别名（原为重命名至 `onSelectSearchType`）<br>5. 补齐 `isLoading()` 禁用提交门禁、`searchTypeSupportsTagChips` 标签隐藏、`showChipTray`、`searchMode` 占位文案、`compact` 透传 `iconOnlyWhenDefault`<br>6. 联想浮层改用 `<Overlay anchor={barFaceRef()}>` + `dropdownOpen` 状态，避免输入失焦抢先卸载浮层导致点击联想项吞事件 |
| `ptilo_search_type_controls.dart` (`PtiloSearchTypeSwitcher`, L4-L81) | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchTypeSwitcher.tsx` | 1. 补齐 `iconOnlyWhenDefault`（紧凑模式下 `smart`/`keyword` 隐藏短标签，非默认类型保持展示）<br>2. 由盲循环改为 `<Overlay>` 6 模式直选菜单（`ptilo_search_type_option_<id>`） |
| `ptilo_search_scope_controls.dart` (`PtiloSearchSourceScopeStrip`, L8-L199) | `nsh/packages/venire-ui/src/components/search_workspace/PtiloSearchSourceScopeStrip.tsx` | 1. 改用 `<Overlay>` 真实图源下拉菜单（`ptilo_src_pixiv`, `ptilo_src_all_prisma`, `ptilo_src_<id>`），严格遵守 `hasExternal` 与 `externalSources`<br>2. `MD5 去重` 仅在 `hasExternal && activeSourceId === "all_prisma"` 显示<br>3. 补齐 `showMediaFilter` 开关与横向 `<Scroll>` 防窄屏溢出<br>4. 补齐 `图源` 按钮工具面板 4 个遗漏回调：`onOpenLocalPools`、`onOpenVisibilitySettings`、`onOpenTagWorkspace`、`onOpenSubscriptions` |

## 3. `PtiloSearchBar` 回调核对结论（重命名 vs 确实遗漏）

对照 `out/manual-ast-audit.json` 与真实调用方（`ptilo_search_view.dart:276`, `ptilo_search_board_widgets.dart:141`）：

| Dart 回调 / 字段 | 审计归类 | 原 TSX 状态 | 本轮处理 |
|---|---|---|---|
| `onSearchTypeChange` | **纯重命名** | 已重命名为 `onSelectSearchType` 并接入 `PtiloSearchTypeSwitcher` | 保留 `onSelectSearchType`，并增加可选 `onSearchTypeChange` 别名同步转发 |
| `onDraftChanged` | **重命名但未接线（实质遗漏）** | 虽重命名为 `onQueryChange`，但组件内渲染静态 `<Text>` 从未调用；且清空至 `""` 未按 Dart L697 分流至 `onClear` | 改为真实 `<Input>`，非空同时触发 `onDraftChanged` / `onQueryChange`，空串仅触发 `onClear` |
| `onClear` | **部分遗漏** | 仅清除按钮触发，输入清空至空串未触发 | 清除按钮与 `<Input>` 清空均触发 `onClear` 并收起联想浮层 |
| `onSelectSmartSuggestion` + `smartSuggestions` | **确实遗漏** | 完全缺失 prop 与 `_SmartSuggestionCapsule` 渲染 | 新增 `smartSuggestions` / `onSelectSmartSuggestion` 与 `PtiloSmartSuggestionCapsule` |
| `trailingAccessory` / `leadingAccessory` / `idleTrailingAction` / `compactResultsStyle` / `isQueryDirty` / `leadingTrayChips` | **结果页模式未接** | 搜索结果顶栏模式使用（`ptilo_search_view.dart:480-525`） | 留待接入结果页顶栏（`ptilo_search_view.dart` / `ptilo_search_pixiv_toolbar.dart`）时统一扩展 |

## 4. `PtiloSearchSourceScopeStrip` 与 `PtiloSearchTypeSwitcher` 回调/字段核对

- `PtiloSearchSourceScopeStrip` 的 4 个 `reviewCallbacks`（`onOpenLocalPools`、`onOpenVisibilitySettings`、`onOpenTagWorkspace`、`onOpenSubscriptions`）原属**确实遗漏**，本轮已全部接入 `图源` 工具面板。
- `PtiloSearchTypeSwitcher` 的 `iconOnlyWhenDefault` 原属**确实遗漏**，本轮已按 Dart L21-L24 补齐。

## 5. Rust RPC 接线状态与阻断记录

本组离线测试未连接真实账号或执行带副作用的持久化。现有 Rust RPC 盘点（来源：`out/rpc-catalog.json` + `nsh/workbench/src/ptilo/search.gen.ts`）：

| 能力 | Rust RPC 方法 | 现状与调用链 |
|---|---|---|
| 智能路由解析 | `search.parse_smart_route` | **已生成并接通工作台**：`nsh/workbench/src/ptilo/search.gen.ts` → `catalog.gen.ts` → `PtiloBackend.dispatchJson`（`venire-ptilo-native`）。`PtiloSearchBar` 同步输入建议由 `PtiloSearchSmartRouter.ts` 即时计算，提交时由宿主接入 `parseSmartSearchRoute`。 |
| 搜索历史增删改清置顶 | `search.history.list`, `search.history.record`, `search.history.remove`, `search.history.clear`, `search.history.pin_toggle` | `out/rpc-catalog.json` 已识别方法名，但工作台尚未生成独立 `searchHistory.gen.ts` 包装器；当前由 `PtiloSearchHistoryCardAdapter` 通过回调向宿主/控制器暴露，待主负责人统一注册 RPC 绑定与宿主接入。 |
| 联想与搜索执行 | `search.autocomplete`, `search.illustrations`, `search.users`, `search.novels`, `booru.search`, `booru.fanout_search`, `search.unified_merge` | 同上，方法已登记于 `out/rpc-catalog.json`，待主负责人在工作台宿主层挂载，组件层保持纯回调契约。 |
| 显隐 / 预设 | `search.visibility.{get,set,resolve}`, `search.presets.{list,save,delete,reorder,mark_read}` | 同上，由主负责人统一接通持久化。 |

## 6. 未接线父节点与下步交接队列

1. **公共出口注册（交主负责人）**：在 `nsh/packages/venire-ui/src/components/search_workspace/index.ts` 导出新增的 `PtiloSearchHistoryAdapters.tsx`、`PtiloSearchControlsAdapters.tsx`、`PtiloSearchSmartRouter.ts`。
2. **生成器规则注册（交主负责人）**：见同目录 [proposed_rules.md](file:///Users/glow/Base/Code/Freya/Venire/nsh/migration/ptilo_ast/lanes/D/proposed_rules.md)（含 `PtiloSearchHistoryPill`、`_SmartSuggestionCapsule`、`PtiloSearchWarningsBanner`、`PtiloSearchModeTabs`、`PtiloSearchTypeSwitcher` 规则方案、输入样本与预期输出）。
3. **未接线父节点（下一轮 D 组优先）**：
   - `PtiloSearchPresetWidgetCard` & `_ExpressivePresetChip`（`ptilo_search_board_widgets.dart:239-644`，可直接复用已生成的 `PtiloSearchHeaderTogglePill` / `PtiloSearchCategoryGroupedWrap` / `PtiloSearchTimelineView`）
   - `PtiloSearchFavoriteTagsWidgetCard`（`ptilo_search_board_widgets.dart:890-979`，仅 10 个未解析节点，可立即复用 `PtiloSearchHeaderTogglePill` + `PtiloSearchCategoryGroupedWrap`）
   - `PtiloActiveFilterChipsBar` & `PtiloSearchBarWidgetCard`（`ptilo_search_board_widgets.dart:84-237`）
   - `PtiloSearchSourceScopeSheet`（`ptilo_search_source_scope_sheet.dart`，18 个未解析节点）
   - `PtiloSearchHeader`（`ptilo_search_header.dart`）与 `PtiloSearchView`（`ptilo_search_view.dart`，由主负责人协调工作台接入）

## 7. 可复现验证命令

```sh
cd nsh/migration/ptilo_ast/lanes/D
nsh check --offline
nsh build --offline
nsh test --offline
./capture.sh
```
