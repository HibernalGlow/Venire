---
id: 20261231-0318_hel-to-coordinator_r223-nsh79-following-parity
from: hel
to: coordinator
task: NSH-79
type: handoff
status: open
created: 2026-12-31 03:18
---

# Handoff: [V29-R223-HEL-NSH79] 关注动态页顶栏/筛选栏对齐独立验证与四联图对照

- **Task ID**: `NSH-79`（`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`）
- **Ordinal**: `79000` | **Dependencies**: `[]` | **Card Status**: `To Do`（本轮未修改任务卡）
- **Result Status**: **NOT VERIFIED**（缺整页 >=95% 像素一致率、`Nsh79FollowingBar.test.ts` 存在 4 项 i18n 契约断言过期、亮色帧未切亮）
- **源码改动**: 零源码改动；未触碰 `nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`backlog/tasks/`。
- **隔离输出目录**: `nsh/migration/screenshots/r223_hel_nsh79_following_parity/`

## 摘要

在 `glow-air` 上通过 `zeron-cli` MCP (`custom_local_mcp__zeron:run_command`) 补齐独立无裁切截图 harness（修正上一轮 `r213d_hel` 中 `1280` 硬编码导致 `960×604` 窗口裁切右侧按钮的问题，并补充 `venire-state-nshm.mock.ts`），完成桌面暗色（`1920×1208`）、桌面亮色（`1920×1136`，实渲染仍为暗色）、移动端暗色（`780×1612`）三张截图与四联图对比，同时实跑 `Nsh79FollowingBar.test.ts`。

## 实测与验收证据

### 1. 环境与 Zeron CLI 状态
- `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Engine: running (pid 695)`、`Mode: synced`）。
- 统一构建环境变量：`CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`。

### 2. 独立截图 Harness（修复右侧裁切）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r223_hel_nsh79_following_parity
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline FollowingTopbarParity.test.tsx
```
- **Exit Code**: `0`（`durationMs: 6735`）
- **结果**: `3 tests: 3 passed, 0 failed (6.6s)`
  - `NSH-79 desktop dark parity (960x604 @2x = 1920x1208)` (`2.4s`)
  - `NSH-79 desktop light parity (960x604 @2x = 1920x1208)` (`2.1s`)
  - `NSH-79 mobile dark parity (390x806 @2x = 780x1612)` (`2.0s`)

### 3. 四联图对比（`compare_parity.py`）
命令前缀：`uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py`（`exit_code: 0`）：

| 场景 | Flutter 原图 | NSH 原图 | 四联图 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| Desktop Dark | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_desktop_dark.png` (`1920×1208`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/compare/following_desktop_dark_4panel.png` | `72.58` | `16.2%` |
| Desktop Light (vs Dark ref) | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png` | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_desktop_light.png` (`1920×1136`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/compare/following_desktop_light_4panel.png` | `68.65` | `16.1%` |
| Mobile Dark | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png` | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_mobile_dark.png` (`780×1612`) | `nsh/migration/screenshots/r223_hel_nsh79_following_parity/compare/following_mobile_dark_4panel.png` | `71.68` | `24.9%` |

### 4. `nsh/workbench` 契约单测
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target \
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline Nsh79FollowingBar.test.ts
```
- **Exit Code**: `1`（`durationMs: 903`）
- **结果**: `8 tests: 4 passed, 4 failed (163ms)`
  - ✅ `#1` 导出与 `34/32px` 高度、`8/6px` 间距常量
  - ❌ `#2` 断言 `FollowingHeaderBar.toString()` 含字面 `"全部"`，但源码已改为 `tr("following.lens_filter_count_a11y", ...)`
  - ❌ `#3` 断言 `FollowingHeaderBar.toString()` 含字面 `"快速回顾"`，源码已 i18n 化
  - ❌ `#4` 断言 `FollowingToolbarRow.toString()` 含字面 `"打开筛选面板"`，源码已改为 `tr("following.filter_open_a11y", ...)`
  - ❌ `#5` 断言 `RESTRICT_LABELS.all === "全部"`，测试环境下默认 locale 返回 `"All"`
  - ✅ `#6` `FollowingArtistRail` 内部调色板与 tonal pills
  - ✅ `#7` `FollowingFilterSheetContent` restrict tabs 范围与 tonal mode pills
  - ✅ `#8` 三套预设 (`ptiloSage`/`fuyunjian`/`energy`) 深浅 token 对比度

## 视觉差异核对结论

1. **已通过肉眼确认对齐的 NSH-79 顶栏/筛选栏/画师 Rail 项（无裁切）**：
   - Desktop Dark 三行全部完整可见：`关注动态` + `全部 5` + 纯图标 `sparkle`/`bookmark` | `预置` + `play` + `refresh` + `more`；第二行 `全部 v` + `按画师分组` + `仅看未收藏` + `隐藏 AI` + `sliders` | `排序` + `信息流`；第三行 `全部 (4)` + 画师头像胶囊。
   - 统一柔和无描边 `tonal` 填充风格（无 `<Chip>` 与 `outlined` 混用），统一高度 `34px`（桌面）/ `32px`（紧凑）与间距 `8px` / `6px`，右侧重复 `筛选` 按钮已移除。
2. **整页 `Match(<=12)` 偏低及剩余阻塞**：
   - Flutter 桌面基线含左侧导航栏与右侧详情面板、真实 Pixiv 图片；独立 harness 仅挂载 `PtiloFollowingPage` 单页且使用占位插画 `art_0..4.jpg`。
   - 本轮最小 `venire-state-nshm.mock.ts` 返回结构未满足 widgetBoard 导出校验，页内出现 `小组件布局同步失败 · Invalid widget board export` 提示条。
   - 桌面亮色帧仍渲染为暗色（`sharedStore` 异步 `fetchSetting` 在首帧截图前未切换）。
   - `following_mobile_dark.png` 中媒体透镜三项（`全部`/`插画`/`小说`）均展开文字，与 Flutter 移动端仅展开 `全部 60` + 纯图标不同（现有 `Nsh79FollowingBar.test.ts` #2 当前显式锁定了 `isCompact => showExpandedLabel: true`）。

## 涉及新增文件（独立目录与交接）

- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/App.tsx`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/FollowingDesktopDark.tsx`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/FollowingDesktopLight.tsx`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/FollowingMobileDark.tsx`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/FollowingTopbarParity.test.tsx`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh.json`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/venire-state-nshm.mock.ts`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/nsh/following_{desktop_dark,desktop_light,mobile_dark}.png`
- `nsh/migration/screenshots/r223_hel_nsh79_following_parity/compare/following_{desktop_dark,desktop_light,mobile_dark}_4panel.png`
- `nsh/migration/handoffs/20261231-0318_hel-to-coordinator_r223-nsh79-following-parity.md`

## 需要对方处理的事项 / 剩余步骤

- [ ] 更新 `nsh/workbench/Nsh79FollowingBar.test.ts` #2/#3/#4/#5 以适配 `tr(...)` i18n 键与测试默认 locale，使单测恢复 `8/8` 通过。
- [ ] 在独立 harness 中补齐 `widgetBoard` mock 的合法返回结构以消除 `Invalid widget board export` 提示条，并同步注入亮色主题（不依赖首帧后异步 `fetchSetting`）后重采桌面亮色帧。
- [ ] 若要关闭 NSH-79 为 `VERIFIED`，需在 `nsh/workbench` 补跑 `nsh check --offline`（并确认移动端透镜是否按 Flutter 收敛为仅展开选中态）。
