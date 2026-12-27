# Handoff: Group G → Coordinator (NSH-5 PtiloSearchWorkspace 实机整页基线解除阻塞与源码对齐)

- **Task**: `NSH-5`
- **From**: `group-g`
- **To**: `coordinator`
- **Date**: `2026-12-27`
- **Action Requested**: 请在 `nsh/migration/ledger/ptilo_batch1_ledger.md` 中更新 Group G 状态与实机整页基线路径（`zephyr` Rust hook 阻塞已通过实机截图规避）；并在宿主非沙箱环境重跑 `SearchWorkspaceShowcase.test.tsx` 与整页宽屏对齐复测。

## 1. 实机基线解除阻塞与裁剪资产
- 直接采用 live-app 实机基线（`ptiloSage` Expressive Dark，无 `zephyr` Rust hook 依赖）：
  - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）
  - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`（`585×1209`）
- 新增裁剪基线（`nsh/migration/screenshots/group_g_search_real/flutter/`）：
  - `real_search_scope_strip.png` (`750×70`)
  - `real_search_super_board.png` (`1150×216`)
  - `real_search_bar_crop.png` (`1110×98`)
  - `real_search_workspace_left.png` (`1172×1209`)
  - `real_search_mobile_bar.png` (`565×230`)

## 2. 首次真实整页 4-Panel 对比指标
- `nsh/migration/screenshots/group_g_search_real/compare_desktop_full.png`：`MAE=17.36`, `Match(<=12)=56.5%`
- `nsh/migration/screenshots/group_g_search_real/compare_mobile_full.png`：`MAE=17.65`, `Match(<=12)=68.8%`
- 差异主因：
  1. 桌面端右侧详情栏宽度差异（实机约 `580px` vs NSH `assembled_demo` 约 `417px`），导致整块 `搜索小组件看板` 与 `搜索历史与置顶` 向右偏移约 `160px`。
  2. 实机 Flutter `tab-search.png` 的搜索框占位符存在垂直偏下渲染瑕疵，NSH 保持垂直居中（未逆向复制 Bug）。
  3. 演示数据差异（实机为真实 `~/.freya/` 历史与标签，NSH 为示例数据）。

## 3. 已完成的 Dart 源码 1:1 修复（`PtiloSearchBar.tsx`）
- `prefixIcon`：`width: 34 / icon: 18` → `width: 41, marginLeft: 6, paddingLeft: 12 / icon: 20`（对齐 `ptilo_search_bar_and_controls.dart` L648, L718-731）。
- 提交按钮字号与紧凑内边距：`text-[13px]` → `text-[14px]`（Dart `labelLarge w600`），`paddingLeft/Right: props.compact ? 14 : 16`。
- 芯片托盘顶部间距：`pt-[10px]` → `pt-[8px]`（Dart L911）。
- 未改动共享热点文件（`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`）。

## 4. 环境阻塞说明
- 当前沙箱内执行 `/Users/glow/.local/zeron-cli/zeron` 返回 `Operation not permitted`，无法在本次会话内重跑 `SearchWorkspaceShowcase.test.tsx` 获取修复后的最新 NSH 截图。
- 下一步建议：在允许 Zeron CLI 的本地终端运行 `SearchWorkspaceShowcase.test.tsx` 并对齐 `assembled_demo` 桌面端详情栏宽度后再做 4-Panel 复测。
