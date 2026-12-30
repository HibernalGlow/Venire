# V29-R203-HEL-FIX-SEARCH-LIGHT 回执

- **任务**: 修复 `search_shell_light.png` 浅色模式对比度与深色卡片残留，以及 `SearchShellRealParity.test.tsx` 中 `筛选 · 最新` 未弹出 `按热度` 与筛选计数的问题。
- **状态**: 代码修复完成，`nsh test --offline` 全流程逻辑断言通过（1/1）；`--target macos` 实拍截图因本机 `/Users/glow/.nsh/bin/nsh-macos-host` 缺失（且约束禁跑 `cargo`）待宿主机具备 host 二进制后复拍确认。

## 根因与改动

1. **Light 模式对比度与深色卡片残留**
   - `nsh/workbench/src/PtiloSearchBoardSections.tsx`: `SearchBoardMainContent` 原先 `const c = props.colors;` 静态快照冻结了挂载时的暗色色板（导致「搜索小组件看板」文字、绿色搜索栏、`搜索预设`、`搜索历史与置顶` 卡片在切到浅色模式时仍保持暗色）。已改为 `const c = () => props.colors;` 并全部改为 `c().*` 响应式访问。
   - `nsh/migration/screenshots/group_search_shell_real/nsh-m3.shim.tsx`:
     - `VenireExpressiveThemeProvider` 未向 `ThemeProvider` 透传 `appearance`，shim 内部 `currentIsDark` 始终为 `true`；新增 `export function setShimIsDark(dark: boolean)`。
     - `Chip` 原先将 `bg` / `fg` 提升为组件体静态常量，现改为 `() => ...` 响应式计算，确保未选/已选 Chip 随主题切换即时更新。
   - `nsh/migration/screenshots/group_search_shell_real/SearchShellRealParity.tsx`: 初始化及 `toggleTheme` 同步调用 `setShimIsDark(next)`。

2. **Filter Dialog 未弹出与筛选计数 Bug**
   - `nsh/migration/screenshots/group_search_shell_real/nsh-m3.shim.tsx`: `Dialog` 原先 `if (!props.open) return null;` 在首次挂载时固化为 `null`，改为 `return props.open ? (...) : null;`。
   - `nsh/workbench/PtiloSearchBoardView.tsx`: 将 `<SearchFilterDialog>` 改为条件挂载 `{filterOpen() ? (<SearchFilterDialog ... />) : null}`（兼容真实 `nsh-m3@0.3.3` 与 shim）。
   - `nsh/workbench/PtiloSearchBoardView.tsx` & `nsh/workbench/search/SearchFilterDialog.tsx`: 修正 `activeFilterCount()` / `activeCount()`——因 `DEFAULT_SEARCH_FILTER_CRITERIA.sortLabel` 为 `"按热度"` 而看板默认为 `"最新"`，原先两者均返回 `0`；现仅在 `sortLabel === "最新"` 时视为默认，选择 `"按热度"` 后正确计为 `1` 并触发 `"筛选 · 按热度 · 1"` 与空态 `"重置筛选"`。

## 验证结果

- `nsh test --offline`（临时断言脚本覆盖：暗色智能建议 → 切浅色 → 切回暗色 → 点击 `筛选 · 最新` → 出现并点击 `按热度` → 点击 `应用筛选并搜索` → 验证 `筛选 · 按热度 · 1` 与 `重置筛选`）：**1 passed, 0 failed (806ms)**。临时脚本已删除。
- `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/.nsh/bin/nsh test --target macos --offline SearchShellRealParity.test.tsx`：阻塞于 `error nsh-macos-host for macos not found at /Users/glow/.nsh/bin/nsh-macos-host`（按铁律未跑 `cargo`）。
- 约束核查：未碰 `App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`expressive_theme.tsx`、`done_queue.jsonl` 等禁用文件；`nsh.json` 零依赖未改动。
