# V29-R163-HEL-UI-PG-SET-MAIN 回执

- **任务**：设置主页 `nsh/workbench/pages/PtiloSettingsPage.tsx` 无障碍与动态明暗语义色改进
- **状态**：已完成代码改动（未运行测试/构建/提交，由宿主机 AGY 兜底）

## 改动摘要（`nsh/workbench/pages/PtiloSettingsPage.tsx`）

1. **搜索栏（`SearchBar`，`settings-search-input`）**
   - 新增动态 `accessibilityLabel`：有关键词时播报 `搜索设置，当前关键词 <query>`，空态播报 `搜索设置：主题、画框、WebDAV、手势`。
2. **设置主页标题图标底色**
   - `withAlpha(sc.primary, 0.22)` 改为按明暗模式动态区分：`sc.isDark ? 0.24 : 0.16`。
3. **Bento 导航项（`settings-nav-${sec.id}`）**
   - 新增 `accessibilityLabel`（包含 `title`、`subtitle` 与选中状态）及 `accessibilityState={{ selected: active }}`。
   - 边框色改为动态明暗语义透明度：选中态 `sc.isDark ? 0.78 : 0.65`，未选中态 `sc.isDark ? 0.32 : 0.42`（复用 `resolveAccent(sec.accent, tc())` 与 `sc.outlineVariant`）。
4. **折叠侧栏导航项（`NavigationRailItem`，`settings-rail-${sec.id}`）**
   - 新增 `accessibilityLabel` 与 `accessibilityState={{ selected: active }}`。
   - 选中图标色调整为语义色 `sc.onPrimaryContainer`，未选中保持 `sc.onSurfaceVariant`。
5. **详情页头部视图模式分组按钮（`ButtonGroup` / `ButtonGroupItem`）**
   - `ButtonGroup` 新增 `accessibilityLabel="设置布局视图模式"`。
   - `ButtonGroupItem`（`settings-view-mode-${m}`）新增动态 `accessibilityLabel` 与 `accessibilityState={{ selected: modeSelected }}`。
6. **通用按钮/筛选芯片封装（`Pill` / `Chip`）**
   - 新增动态 `accessibilityLabel` 与 `accessibilityState={{ selected: opt.active }}`。

## 约束核对

- Props / export 契约保持不变（未修改 `PTILO_SETTINGS_SECTIONS`、`PtiloSettingSectionId`、`PtiloSettingSectionSpec`、`PtiloSettingsPageProps`、`SettingsLayoutViewMode`、`PtiloSettingsPage`）。
- 未新增导入，未触碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/` 及 `done_queue.jsonl`。
- 仅使用 `connect_folders` / `view_file` / `replace_file_content` / `write_to_file`，未调用 `run_command` / `grep_search` / `list_dir`。
