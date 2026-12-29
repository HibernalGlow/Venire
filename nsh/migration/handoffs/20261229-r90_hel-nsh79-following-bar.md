# Handoff: R90-HEL-NSH79-FOLLOWING-BAR

- **Task ID**: `NSH-79` (`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`)
- **Date**: `2026-12-29`
- **Executor**: `r90_hel` (Helium / `--neon-limited`)
- **Target Branch Policy**: 未执行 `git commit`，未修改 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`，也未改动调用方 `PtiloFollowingPage.tsx`。

## Changes

1. **`nsh/workbench/pages/ptilo_following_page_header.tsx`** (`217` 行，`<= 1000`):
   - 引入统一控件高度常量：`DESKTOP_CONTROL_HEIGHT = 34`、`COMPACT_CONTROL_HEIGHT = 32`，以及统一 `itemGap`（桌面 `8px`、紧凑 `6px`）。
   - 将原 `<ButtonGroup variant="connected" size="extraSmall">` 替换为柔和 `tonal` 胶囊组（`rounded-full`，无描边）：
     - 选中态：`primaryContainer` / `onPrimaryContainer`。
     - 未选中态：`surfaceHigh` / `onSurfaceVariant`。
   - **桌面端媒体透镜组收敛为紧凑样式**（对齐 Flutter 原版 `tab-following.png`）：
     - 仅在当前选中透镜展开文字与计数（如 `全部 60`）；未选中透镜收敛为纯图标紧凑圆形按钮（`34×34`，保留完整 `accessibilityLabel` 与原有 `testID`：`following-lens-all` / `following-lens-illust` / `following-lens-novel`）。
   - 顶栏右侧动作按钮（`following-quick-review-btn` / `following-refresh-btn` / `following-more-btn`）及移动端返回/设置/头像统一使用 `controlHeight()` 与 `itemGap()`。

2. **`nsh/workbench/pages/ptilo_following_page_sections.tsx`** (`665` 行，`<= 1000`):
   - 新增内部辅助组件 `FollowingTonalPill`（柔和 `tonal` 无描边胶囊，支持 `selectedTone: "primary" | "secondary"`、图标槽位与统一高度）。
   - **消除同一行 `outlined` Chip 与实心 `tonal` 混用**：
     - `FollowingToolbarRow` 中 `following-filter-button`、`following-quick-group-btn`、`following-quick-hide-bookmarked-btn`、`following-quick-hide-ai-btn` 及 `restrictTabs` 全部从默认 `outlined` `<Chip>` 替换为 `FollowingTonalPill`。
     - `FollowingArtistRail` 中 `following-rail-all` 与 `following-rail-artist-*` 全部替换为 `FollowingTonalPill`（组件内部直接调用 `useFollowingPalette()`，无需修改 `PtiloFollowingPage.tsx` 调用签名）。
     - `FollowingFilterSheetContent` 中 `QUICK_BAR_MODE_META` 快捷栏选项也统一为 `FollowingTonalPill`。
   - **统一三行高度与 `gap` 节奏**：
     - 桌面端统一 `34px` 高度与 `8px` `gap`（紧凑移动端统一 `32px` 高度与 `6px` `gap`）。
     - 右侧 `following-sort-toggle` 与 `following-layout-mode-toggle` 同步使用 `size={controlHeight()}`。
   - **去除重复的「筛选」入口**：
     - 移除桌面端右侧重复的 `following-filter-sheet-btn`（「筛选」），保留左侧 `following-filter-button`（「全部 v」/筛选摘要）作为唯一筛选面板入口。

## Static Verification

- **行数与红线检查**：
  - `nsh/workbench/App.tsx`: `437` 行（`<= 600`）。
  - `nsh/workbench/pages/ptilo_following_page_header.tsx`: `217` 行（`<= 1000`）。
  - `nsh/workbench/pages/ptilo_following_page_sections.tsx`: `665` 行（`<= 1000`）。
- **残留扫描**：
  - `grep -nE "<Chip|following-filter-sheet-btn|node:" nsh/workbench/pages/ptilo_following_page_header.tsx nsh/workbench/pages/ptilo_following_page_sections.tsx` → `ZERO_DISALLOWED_MATCHES`（0 处 `<Chip>`、0 处重复筛选按钮、0 处 `node:` 导入）。
- **热点隔离检查**：
  - 仅修改 `ptilo_following_page_header.tsx`、`ptilo_following_page_sections.tsx` 并新增本 handoff；未触碰 `vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`。

## Host Verification Pending (Sandbox Blocked)

- 本执行沙箱拦截了 `~/.nsh/bin/`（`ls: /Users/glow/.nsh/bin/: Operation not permitted`），且 `nsh` 不在沙箱 `PATH` 中，无法直接运行 `nsh check --offline` 或生成对照截图。
- 请在宿主环境复跑以下验证：
  1. `cd nsh/workbench && nsh check --offline`
  2. 关注动态页相关测试与视觉检查（如 `DiscoverShowcase.test.tsx`）
  3. 对照 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` 核验三行高度对齐、纯 `tonal` 容器风格、紧凑媒体透镜组及单「筛选」入口效果。
