# V29-R187-HEL-WIRE-SETTINGS-KIT 回执

- **任务**: 在真实渲染的 `nsh/workbench/pages/PtiloSettingsPage.tsx` 接入设置搜索栏/搜索引擎与可折叠诊断中心。
- **修改文件**: `nsh/workbench/pages/PtiloSettingsPage.tsx`（438 → **515 行**，<= 580 行）。
- **未改动约束确认**: 未写 `done_queue.jsonl`；未碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`venire_swimlane`、`venire_telegram_ui` 及并行白面鸮会话文件（`appStartupCache.ts`、`appFallbackData.ts`、`appBackendController.ts`、`expressive_theme.tsx`）。

## 真实页面新增 import
- `../../packages/venire-ui/src/components/settings/settings_kit_search_parity`:
  - `VenireSettingSearchBar`
  - `VenireSettingSearchEngine`
  - `type VenireSettingSearchCategory`
- `../src/flutter_parity/venire_diagnostics_widgets`:
  - `VenireDiagnosticsCenterView`
- 移除未再使用的 `SearchBar`（`nsh-m3`）。

## 用户肉眼可见的变化
1. **设置页搜索栏与实时过滤**（桌面与移动端均可见）：
   - 首页顶部的搜索输入框已切换为 MD3 Expressive 胶囊样式的 `VenireSettingSearchBar`（`testID="settings-search-input"`），支持一键清空。
   - 输入关键词即通过 `VenireSettingSearchEngine.search(...)` 对 `PTILO_SETTINGS_SECTIONS`（20 项）做多词分词与评分排序，实时筛选并重排可见 Bento 卡片。
   - 搜索栏下方新增动态计数提示（空闲显示 `共 20 项设置`，搜索时显示 `匹配 N 项设置`）。
2. **可折叠调试与性能诊断中心入口**（桌面与移动端均可见）：
   - 首页搜索栏下方右侧新增 `诊断中心` / `收起诊断` 胶囊按钮（`testID="settings-home-diagnostics-toggle"`）；移动端点击展开会自动切换到详情面板。
   - 桌面端详情页顶栏操作区（`换形` 左侧）新增 `诊断中心` / `收起诊断` 按钮（`testID="settings-header-diagnostics-toggle"`）。
   - 展开后在详情滚动区顶部以圆角容器渲染完整 `VenireDiagnosticsCenterView`（`testID="settings-diagnostics-center-panel"`，支持返回/收起回调）。

## 自检结果
- `wc -l nsh/workbench/pages/PtiloSettingsPage.tsx`: `515` 行（符合 `<= 580`）。
- `/opt/homebrew/bin/bun build --no-bundle`（非并发 cargo）：
  - `PtiloSettingsPage.tsx` → `40.14 KB` (47ms) 通过。
  - `settings_kit_search_parity.tsx` → `35.98 KB` (65ms) 通过。
  - `venire_diagnostics_widgets.tsx` → `51.00 KB` (64ms) 通过。
