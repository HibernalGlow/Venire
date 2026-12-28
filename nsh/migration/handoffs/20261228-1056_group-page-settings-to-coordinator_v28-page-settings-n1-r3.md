# [V28-PAGE-SETTINGS-R3] R3 Handoff — `PtiloSettingsPage`

- **From**: `group-page-settings`
- **To**: `coordinator`
- **Date**: 2026-12-28 10:56
- **Status**: `PARTIAL`（9 组中 8 组较 R2 显著回升，桌面端 `media` 达 `73.2%`、`appearance` 达 `62.0%`，但尚未达 `>=95%` 门禁且待 `coordinator` 接入宿主 `App.tsx`）
- **Previous Handoff**: `nsh/migration/handoffs/20261228-1047_group-page-settings-to-coordinator_v28-page-settings-n1-r2.md`

## 1. R2 回退根因排查与 R3 修复内容

通过 Python PIL 采样 `flutter_latest/ptilo/desktop/settings-*.png` 与 R2 截图的真实 RGB，确认两类主要根因：
1. **卡片与面板表面色偏移**：Flutter 原版 `pane_bg` 为 `#11140E`、左侧导轨为 `#1E211A`、普通设置卡为 `#1F231A`、Fushi 视频视口为 `#33362E`；R2 复用 `ptiloSettingsCardBackground` 偏亮（`#292B25`），导致全页产生 ~10 RGB 系统性色差。已在 `PtiloSettingsPage.tsx` 的暗色 Calm M3E 模式下本地校准 `paneBg`/`railBg`/`cardBg`/`cardSurfaceRaised`（不改动 `theme.json` 或共享 `settings_tokens.ts`）。
2. **R2 精简导致下半屏区块缺失**：
   - `fushiMedia`（`62.2% → 39.4%`）：R2 删掉了顶部全宽「播放器与流媒体调试台」和下方高视口「Fushi 实时画面视口」（`#33362E` vs 空背景 `#12140F` 差 34 RGB）。R3 已完整恢复并对齐标题为 `Fushi 播放器`。
   - `network`（`55.4% → 44.9%`）：R3 补回双列 Bento 下方的全宽橄榄绿「连接方式」横幅与 `App API` / `OAuth` 列表行，对齐标题 `网络与直连`。
   - `download`（`48.0% → 35.3%`）：R3 补回「后台调度与自动联动」「边看边存（按站点）」与目录分类胶囊，对齐标题 `下载配置`。
   - `navigation`（`34.0% → 26.7%`）：R3 补回双列 Bento 实时舞台（`Rossi / Ptilo` 切换器 + 双色预览卡）、`切换工作空间`、`Dock 与导航形态`、`统一单色 Glyph 图标` 与「桌面端与移动端工作空间入口」卡片。
   - `permissions`（`51.2% → 45.8%`）：R3 恢复顶部双列 Bento（说明卡 + `存储与文件访问`/`系统与后台运行`）及下方 5 张全宽权限行卡片。
   - 修复 TS2322（无效图标 `"dockBottom"` 替换为 `"compass"`）。

## 2. 改动文件（严格在专属写域内，无 `git commit`）

- `nsh/workbench/pages/PtiloSettingsPage.tsx`（**997 行**，符合 `<= 1000` 行约束）
- `nsh/migration/screenshots/group_page_settings/nsh/*.png`（R3 更新截图）
- `nsh/migration/screenshots/group_page_settings/compare/*_compare.png`（R3 更新 9 组四联图）
- 本 handoff：`nsh/migration/handoffs/20261228-1056_group-page-settings-to-coordinator_v28-page-settings-n1-r3.md`
- 经 `git status --short` 确认未改动 `nsh/workbench/App.tsx`（预存 dirty）、其他 `pages/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。

## 3. 验证命令与退出码

1. 行数检查 + 类型检查 + 离线构建（`nsh/migration/screenshots/group_page_settings/`）：
   - `nsh check --offline && nsh build --offline`
   - 退出码：`0`；`997` 行；`✓ No type errors in .`；`✓ Built App.tsx into .nsh/out (265.4 KB js, 644.0 KB bytecode, 70ms)`
2. macOS GUI 测试与截图（经 `/Users/glow/.local/zeron-cli/zeron mcp` `run_command` 在 `glow-air` 运行）：
   - `mkdir -p nsh compare && nsh test --offline --target macos SettingsPage.test.tsx`
   - 退出码：`0`（`6589ms`）
   - 结果：`✓ 4 tests: 4 passed, 0 failed (6.5s)`
3. 9 组四联图对比（`python3 nsh/migration/tools/compare_parity.py`）：
   - 退出码：`0`（全部 9 组）

## 4. 四联图量化对比（R1 → R2 → R3）

| 场景 | R1 Match(<=12) | R2 MAE | R2 Match(<=12) | R3 MAE | R3 Match(<=12) | R2→R3 变化 |
|---|---:|---:|---:|---:|---:|---|
| `media_desktop` | 62.2% | 22.83 | 39.4% | **13.95** | **73.2%** | **+33.8pp** |
| `permissions_desktop` | 51.2% | 19.60 | 45.8% | **18.99** | **58.8%** | **+13.0pp** |
| `navigation_desktop` | 34.0% | 24.96 | 26.7% | **23.44** | **37.3%** | **+10.6pp** |
| `download_desktop` | 48.0% | 22.68 | 35.3% | **21.61** | **43.3%** | **+8.0pp** |
| `appearance_desktop` | 48.5% | 21.07 | 55.7% | **16.30** | **62.0%** | **+6.3pp** |
| `network_desktop` | 55.4% | 20.92 | 44.9% | **19.27** | **50.2%** | **+5.3pp** |
| `index_mobile` | 33.3% | 35.32 | 29.2% | 37.44 | **33.5%** | **+4.3pp** |
| `cards_desktop` | 54.8% | 21.37 | 54.0% | **20.01** | **56.5%** | **+2.5pp** |
| `appearance_mobile` | 44.5% | 31.78 | 39.0% | 32.87 | 36.5% | -2.5pp |

原图路径：`nsh/migration/screenshots/group_page_settings/nsh/settings_*.png`。
四联图路径：`nsh/migration/screenshots/group_page_settings/compare/*_compare.png`。

## 5. 视觉核查与剩余缺口

- **视觉核查**：`media_desktop`、`appearance_desktop`、`permissions_desktop`、`network_desktop` 的结构与暗色表面色已高度贴近 Flutter 原版，4× 差异图主要剩文字字重/字形微差、卡片内边距与局部控件高度偏移。
- **剩余缺口**：
  1. 原始像素 `Match(<=12)` 尚未达 `>=95%`（桌面端最高 `media_desktop` `73.2%`、`appearance_desktop` `62.0%`；移动端 `index_mobile` `33.5%`、`appearance_mobile` `36.5%`）。
  2. 独立 harness 左侧 `64px`  rail 与 Flutter 真机最外层 `60px` 应用侧栏宽度差 `4px`，导致全屏水平方向产生微量位移；实际接入 `App.tsx` 宿主后需联合重测。
  3. `appearance_mobile` 因收紧顶栏/卡片 padding 微降 `-2.5pp`，R4 可按 `mobile/settings-appearance.png` 单独恢复移动端留白节奏。
  4. 建议将 `PtiloSettingsPage.tsx`（997 行）在后续波次拆出子面板模块，保持充足余量低于 1000 行。
  5. 待 `coordinator` 评估是否将 `#11140E` / `#1E211A` / `#1F231A` 同步回共享 `settings_tokens.ts`。
