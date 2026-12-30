# V29-R213-HEL-PARITY-G-SEARCH 回执

- **任务**: `V29-R213-HEL-PARITY-G-SEARCH`（`group_g_search_real` 桌面/移动端 4-Panel 对照）
- **日期**: `2026-12-30`
- **目录**: `nsh/migration/screenshots/group_g_search_real/`
- **状态**: **已生成四联图 / 未标为 VERIFIED**（存在原生尺寸不一致与 `Match(<=12) < 95%`）

## 1. Zeron CLI 状态
- 命令: `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）
- 状态: `Engine: running (pid 695)`, `Mode: synced`, `Data dir: /Users/glow/.zeron`

## 2. 目录资产与基线核实
`group_g_search_real/` 现有文件与精确尺寸：
- `compare_desktop_full.png`: `7740×1265` (RGB, 1,587,569 bytes)
- `compare_mobile_full.png`: `2400×1265` (RGB, 749,155 bytes)
- `flutter/real_search_bar_crop.png`: `1110×98` (RGBA, 18,897 bytes)
- `flutter/real_search_mobile_bar.png`: `565×230` (RGBA, 24,970 bytes)
- `flutter/real_search_scope_strip.png`: `750×70` (RGBA, 11,779 bytes)
- `flutter/real_search_super_board.png`: `1150×216` (RGBA, 27,023 bytes)
- `flutter/real_search_workspace_left.png`: `1172×1209` (RGBA, 199,972 bytes)

核实 `compare_desktop_full.png` / `compare_mobile_full.png` 对应真实 Flutter 与 NSH 原图（Panel 1 差值 `MAE=0.0000`，Panel 2 差值 `MAE=0.0001/0.0003`）：
- **桌面端 Flutter 基线**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`）
- **桌面端 NSH 原图**: `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png`（`2360×1520`，**非同原生尺寸**，`compare_parity.py` 内部通过 `LANCZOS` 缩放至 `1920×1209`）
- **移动端 Flutter 基线**: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`（`585×1209`）
- **移动端 NSH 原图**: `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png`（`780×1548`，**非同原生尺寸**，`compare_parity.py` 内部通过 `LANCZOS` 缩放至 `585×1209`）

## 3. 执行命令与结果
```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/g_search_desktop_4panel.png" \
  "V29-R213 group_g_search_real Desktop (tab-search 1920x1209 vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/g_search_mobile_4panel.png" \
  "V29-R213 group_g_search_real Mobile (tab-search 585x1209 vs NSH 780x1548)"
```
- **退出码**: `0`
- **桌面端四联图**: `nsh/migration/screenshots/group_g_search_real/compare/g_search_desktop_4panel.png`（`7740×1265`）
  - **MAE**: `17.36`
  - **Match(<=12)**: `56.5%`
- **移动端四联图**: `nsh/migration/screenshots/group_g_search_real/compare/g_search_mobile_4panel.png`（`2400×1265`）
  - **MAE**: `17.65`
  - **Match(<=12)**: `68.8%`

## 4. Top 5 区域差异（4×3 网格量化）

### 桌面端 (`1920×1209`)
1. `cell(3,1)` `[640:1280, 906:1209]`: `MAE=28.85`, `Match(<=12)=11.3%` — 右下「搜索历史与置顶」标签区因演示数据与 `~/.freya/` 真实历史差异及右侧详情栏宽度不同（Flutter 约 `580px` vs NSH 约 `417px`）导致整块右偏。
2. `cell(3,0)` `[0:640, 906:1209]`: `MAE=25.82`, `Match(<=12)=36.6%` — 左下标签分组与列表条目内容及行高偏移。
3. `cell(2,1)` `[640:1280, 604:906]`: `MAE=24.80`, `Match(<=12)=14.6%` — 中部「搜索历史与置顶」卡片容器与芯片排布错位。
4. `cell(0,0)` `[0:640, 0:302]`: `MAE=19.64`, `Match(<=12)=59.6%` — 顶部标题、图源/scope strip 与搜索栏图标及字号/间距差异；Flutter 基线占位符略微偏下。
5. `cell(1,0)` `[0:640, 302:604]`: `MAE=18.71`, `Match(<=12)=53.6%` — 搜索栏下沿及工具条芯片间距偏移。

### 移动端 (`585×1209`)
1. `cell(3,0)` `[0:195, 906:1209]`: `MAE=39.33`, `Match(<=12)=38.5%` — 底部「通用」标签芯片文本与高度不一致（演示数据 vs `~/.freya/` 真实历史）。
2. `cell(3,1)` `[195:390, 906:1209]`: `MAE=26.08`, `Match(<=12)=34.1%` — 底部右侧标签芯片换行及宽度差异。
3. `cell(2,0)` `[0:195, 604:906]`: `MAE=23.98`, `Match(<=12)=75.1%` — 中下「角色 / 设计 / 场景」分组标题与条目内容不一致。
4. `cell(0,1)` `[195:390, 0:302]`: `MAE=19.92`, `Match(<=12)=59.7%` — 顶部栏右侧 `99+` 徽标缺失、出现 `浅色` 切换按钮及图标差异。
5. `cell(0,0)` `[0:195, 0:302]`: `MAE=19.45`, `Match(<=12)=70.7%` — 顶部返回箭头/标题/图源条及右侧「动」胶囊裁切与横向位置偏移。

## 5. 边界与后续建议
- 仅改动 `nsh/migration/screenshots/group_g_search_real/compare/` 与本回执文件；未触碰源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未提交。
- **未标 `VERIFIED` 原因**:
  1. 现有 NSH 原图与 Flutter 基线存在原生尺寸差异（桌面 `2360×1520` vs `1920×1209`；移动 `780×1548` vs `585×1209`），本轮结果仅作为基线重跑与差异定位。
  2. 桌面 `Match(<=12)=56.5%`、移动 `Match(<=12)=68.8%`，低于 `95%` 验收线。
- 后续应以**严格同尺寸**（桌面 `1920×1209`、移动 `585×1209`）与同数据状态采集最新 NSH 整页截图后重跑四联图。
