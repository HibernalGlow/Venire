# V29-R167-NEON-WULFPERL-SLIM 回执

- **日期**：2026-12-30
- **范围**：`nsh/workbench/WulfperlSkwirTabView.tsx`
- **目标**：接入 `nsh/workbench/src/wulfperlTabViewHelpers.ts` 辅助函数，移除重复内联格式化与筛选逻辑，保持原 props/export/行为不变且行数 <=900。

## 完成改动
1. **移除重复内联逻辑**：
   - 删除内联 `entryBadge` 分支与 `filteredEntries` 过滤实现，改为调用 `getWulfperlEntryBadgeMeta(item, accent())`（同步复用 `badge.glyph`）与 `filterWulfperlEntries(entries(), searchQuery(), selectedTag())`。
   - 移除对 `wulfperlBackend.formatBytes` 的直接依赖，改由 `formatWulfperlEntryStatus` / `formatWulfperlListTrailingStatus` / `buildWulfperlEntryCardA11yLabel` 统一走 `formatWulfperlBytes`。
2. **接入本地化状态、标题与文案字典**：
   - 接入 `WULFPERL_LABELS`、`getModeLabel`、`getViewSwitchLabel`、`getThemeToggleLabel`、`formatClearTagFilter`、`formatTagAdded`、`formatTagRemoved`、`formatWulfperlCardTitle`、`formatWulfperlSidebarTagStatus`、`formatWulfperlDirectoryStatus`、`formatWulfperlTagChipText`。
   - 原生 Skwir 失败提示改用 `formatWulfperlNativeFailureBanner(nativeError())`，消除 `"unknown"` 英文泄漏。
3. **接入安全 URL 规范化与完整 a11y 标签**：
   - 网格缩略图 `<Image src>` 经 `normalizeWulfperlSafeUrl(item.previewUri)` 过滤后再渲染，非法 scheme 回退到 `VenireGlyph`。
   - 侧栏模式切换、卷/目录项、标签筛选/清除、工具栏按钮、搜索框、网格卡片、列表行、目录直读及回退按钮全面接入 `buildWulfperl*A11yLabel`。

## 契约与约束核验
- **行数**：`WulfperlSkwirTabView.tsx` 约 691 行（<=900，严格 <1000）。
- **导出契约**：`WulfperlSkwirTabViewProps` 与 `WulfperlSkwirTabView` 签名及全部回调/行为零变更；全部新增导入均来自已核实的 `./src/wulfperlTabViewHelpers`。
- **边界遵守**：未改动 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88` 及 `done_queue.jsonl`；未调用 `run_command`/`grep_search`/`list_dir`。
- **后续**：交由宿主机 AGY 统一执行类型检查、测试与提交。
