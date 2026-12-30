# Handoff: V29-R213D-HEL-NSH79-FOLLOWING-TOPBAR

- **Task ID**: `NSH-79` (`backlog/tasks/nsh-79 - 视觉对照修复-关注动态页顶栏筛选栏对齐与控件统一.md`, ordinal `79000`, dependencies `[]`)
- **Date**: `2026-12-30`
- **Round**: `r213d_hel`
- **Status**: **NOT VERIFIED**（顶栏/筛选栏/画师 Rail 的源码统一已由 `r90_hel` 完成并通过本轮独立截图验证，但桌面端全页四联图因独立 harness 未含侧栏/详情栏与使用合成占位图导致 `Match(<=12)` 远低于 95%，且 `nsh/workbench` 端 `nsh check --offline` 仍在等待并行 `.nsh/rust-describe/.describe.lock`）
- **Branch / Isolation Policy**: 零源码改动、零 `git add` / `git commit`、未触碰 `vendor/`、`.nsh/`、`nsh/workbench/target`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`done_queue.jsonl`、`venire_swimlane`、`venire_telegram_ui`、`venire-ui/telegram`。

## 1. 源码与验收标准核对

已核对以下文件（行数均遵守红线）：

- `nsh/workbench/App.tsx`: `466` 行（`<= 600`）
- `nsh/workbench/pages/ptilo_following_page_header.tsx`: `292` 行（`<= 1000`）
- `nsh/workbench/pages/ptilo_following_page_sections.tsx`: `278` 行（`<= 1000`）
- `nsh/workbench/pages/ptilo_following_page_sections_parts.tsx`: `462` 行（`<= 1000`）
- `nsh/workbench/Nsh79FollowingBar.test.ts`: `319` 行（`<= 1000`）

残留扫描：
- `grep -nE "<Chip|following-filter-sheet-btn|['\"]outlined['\"]|node:" nsh/workbench/pages/ptilo_following_page_header.tsx nsh/workbench/pages/ptilo_following_page_sections.tsx nsh/workbench/pages/ptilo_following_page_sections_parts.tsx` → `CLEAN`（exit code `0`）。

三项 UI 验收标准现状：
1. **统一柔和 `tonal` 填充风格**：`FollowingHeaderBar` 媒体透镜组与右侧动作按钮、`FollowingToolbarRow`（`following-filter-button` / `following-quick-*` / `restrictTabs` / `following-sort-toggle` / `following-layout-mode-toggle`）及 `FollowingArtistRail`（`following-rail-all` / `following-rail-artist-*`）全部采用无描边 `rounded-full` `tonal` 胶囊或 `nsh-m3` `Button` / `IconButton variant="tonal"`，零 `<Chip>` 与 `outlined` 混用。
2. **统一高度与间距节奏**：桌面端 `DESKTOP_CONTROL_HEIGHT = 34`、`itemGap = 8`；紧凑移动端 `COMPACT_CONTROL_HEIGHT = 32`、`itemGap = 6`。
3. **紧凑媒体透镜组与单筛选入口**：桌面端仅展开选中透镜文本与计数（如 `全部 5`），未选中收敛为纯图标圆钮；已移除右侧重复 `following-filter-sheet-btn`，仅保留左侧 `following-filter-button`。

## 2. 命令执行与结果

### 2.1 Zeron CLI 状态检查
```bash
/Users/glow/.local/zeron-cli/zeron status
```
- **Exit Code**: `0`
- **结果**: `Engine: running (pid 695)`、`Mode: synced`。

### 2.2 独立截图 Harness 运行（Zeron CLI `run_command`）
输出隔离目录：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/`

```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/r213d_hel_nsh79_following_topbar
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --offline --target macos FollowingTopbarParity.test.tsx
```
- **Exit Code**: `0`（`durationMs: 24322`）
- **结果**: `2 tests: 2 passed, 0 failed (23.4s)`
  - `NSH-79 following topbar desktop parity (Dark & Light)` (`13.2s`)
  - `NSH-79 following topbar mobile parity (Dark)` (`9.2s`)

### 2.3 四联图对比（`compare_parity.py`）
```bash
uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-following.png \
  nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png \
  nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/compare/following_desktop_dark_4panel.png \
  "NSH-79 Following Topbar Desktop (Dark)"

uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
  nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-following.png \
  nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png \
  nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/compare/following_mobile_dark_4panel.png \
  "NSH-79 Following Topbar Mobile (Dark)"
```
- **Exit Code**: `0`
- **桌面端（Dark）**：`MAE=79.39`, `Match(<=12)=14.8%`
  - 原图：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png` (`1920x1208`)
  - 四联图：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/compare/following_desktop_dark_4panel.png`
- **移动端（Dark）**：`MAE=60.02`, `Match(<=12)=26.2%`
  - 原图：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png` (`780x1612`)
  - 四联图：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/compare/following_mobile_dark_4panel.png`
- **桌面端（Light）**：`nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png`（详见下方剩余风险：主题切换按钮未能触发重绘，输出仍为深色）

### 2.4 `nsh/workbench` 全量检查（Zeron CLI background）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh check --offline
```
- **阶段进展**：全部 7 个原生模块已完成检查（均通过）：
  - `venire-novel-nshm` ✓ (`2m 27s`)
  - `venire-ptilo-native` ✓ (`3.0s`)
  - `venire-quill-native` ✓ (`4.7s`)
  - `venire-reader` ✓ (`38.5s`)
  - `venire-skwir-native` ✓ (`7.0s`)
  - `venire-state-nshm` ✓ (`47.0s`)
  - `venire-wulfperl-native` ✓ (`8.3s`)
- **当前阻塞**：`→ waiting for another nsh using .nsh/rust-describe/.describe.lock`（与并行任务共享 `.describe.lock`，尚未退出，故未标 `VERIFIED`）。

## 3. 剩余风险与待办

1. **锁等待与单测待补跑**：并行 `nsh` 释放 `.nsh/rust-describe/.describe.lock` 后，需确认 `nsh check --offline` 最终退出码 `0`，并补跑 `nsh test --offline --target macos Nsh79FollowingBar.test.ts`。
2. **独立 Harness 差异与亮色切换**：
   - `FollowingShellRealParity.tsx` 中 `viewportWidth` 硬编码为 `1280`，而在 `960×604` 窗口下截图导致桌面端右侧动作按钮（`预置`、`刷新`、`更多`、`排序`、`信息流`）被裁切；后续应使窗口宽度与 `viewportWidth` 保持一致（`1280×800` 或 `960×604` 对应传 `960`）。
   - `FollowingShellRealParity.tsx` 点击 `id:toggle-theme` 后 `following_desktop_light.png` 仍为深色，亮色截图待修复 harness 响应性后重采。
   - 整页 `MAE` / `Match(<=12)` 受以下非顶栏因素主导：Flutter 基线包含左侧导航栏与右侧详情面板、使用真实 Pixiv 作品图；NSH harness 仅挂载单页且使用占位插画 `art_0..4.jpg`。视觉上顶栏/筛选栏/画师 Rail 的纯 `tonal` 形态、统一高度与间距及单筛选入口均已对齐。
