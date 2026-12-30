# V29-R180-HEL-HEX-NAV-SHOW Handoff

- Date: 2026-12-30
- Scope: P1 语义色 + 无障碍（5 文件）
- Mode: 仅使用 `connect_folders` / `view_file` / `replace_file_content` / `write_to_file`；零编译、零测试、零提交（由宿主机 AGY 兜底）

## 已完成改动

1. `nsh/packages/venire-ui/src/components/sidebar/VenireSidebarNavItem.tsx`
   - 将 `ENERGY_FAMILIES` 内联的 19 处 hex 抽离为具名色系常量（`SIDEBAR_ENERGY_BLUE` / `VIOLET` / `GREEN` / `AMBER` / `RED` / `CYAN`），并让 `green`/`teal` 与 `amber`/`yellow` 复用同一常量；完整保留 `ENERGY_FAMILIES`、`EnergyFamilyName`、`VenireSidebarNavItem` 既有导出。
2. `nsh/workbench/src/ExpressiveShowcaseParts.tsx`
   - 将展示页演示色（10 处内联 hex：种子色、封面底色、暗色护栏样例、封面前景白字）集中提取至 `SHOWCASE_DEMO_COLORS` 具名常量表，零改动渲染与对比度表现。
3. `nsh/workbench/pages/ptilo_discover_page_shared.tsx`
   - 将 `pickContrastInk` 内联及注释中的 6 处 `#F6F8FA` / `#121417` 收敛为具名常量 `CONTRAST_FALLBACK_LIGHT` / `CONTRAST_FALLBACK_DARK`。
4. `nsh/workbench/src/WulfperlSkwirSections.tsx`
   - 导入 `VENIRE_EXPRESSIVE_SURFACES`，将 `dirError` 文本的 `#FF6B6B` / `#D9304E` 替换为 `VENIRE_EXPRESSIVE_SURFACES.dark.error` / `.light.error`。
5. `nsh/workbench/src/PtiloSearchBoardSections.tsx`
   - 为 L92 移动端返回按钮 `role="button"` 补齐普通字符串 `accessibilityLabel="返回"`。

## 约束自检

- 未改动 `expressive_theme.tsx`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`NSH-88`、`done_queue.jsonl`。
- 未引入箭头函数 `style` / `accessibilityLabel` / `accessibilityState`，未使用 `numberOfLines` / `accessibilityRole`，未使用未定义 token（`errorContainer` / `outline`）。
- 既有 `export` 全部完整保留，零调用方破坏。

## 后续（AGY）

- 执行类型检查、单测与构建校验。
