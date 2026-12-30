# V29-R215K-HEL-PARITY-SEARCH-MOBILE2 回执

- **任务**: `V29-R215K-HEL-PARITY-SEARCH-MOBILE2`（搜索页移动端二轮真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **截图组目录**: `nsh/migration/screenshots/group_g_search_real/`
- **关联任务卡**（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 核对）:
  - `NSH-5`: `[Group G] PtiloSearchWorkspace 对齐最新实机图重构（看板/筛选/本地榜/图源可见性/分栏）`（`ordinal: 5000`, `status: In Progress`, `dependencies: []`, `assignee: ['@group-g']`）
  - `NSH-78`: `[视觉对照修复] 搜索页 PtiloSearchBoardView 接入动态主题色（消除 13 处硬编码橄榄绿/青色 Hex）`（`ordinal: 78000`, `status: To Do`, `dependencies: []`, `assignee: []`）
- **状态**: **PARTIAL / 未标为 VERIFIED**（已完成精确尺寸核实与桌面/移动四联图重跑量化；因 `group_g_search_real/` 无组内零依赖 shim harness、Zeron IPC 未监听、现有 NSH 原图与 Flutter 基线原生尺寸不一致且 `Match(<=12) < 95%`，不标为 `VERIFIED`）

## 1. 环境与 Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）:
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- NSH CLI: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`（退出码 `0`）→ `nsh 0.11.1 (9b9260c)`

## 2. 目录资产与原图精确尺寸核实

### 2.1 `nsh/migration/screenshots/group_g_search_real/` 现有文件
- **组内 harness 检查**: 目录内仅含 `compare/`、`flutter/`、`compare_desktop_full.png`、`compare_mobile_full.png`，**不存在**零依赖 shim harness（无 `.tsx` / `.test.tsx` / `nsh.json`）。
- 精确尺寸与色彩模式（Pillow 实测）:
  - `group_g_search_real/compare_desktop_full.png`: `7740×1265` RGB (`1,587,569` bytes)
  - `group_g_search_real/compare_mobile_full.png`: `2400×1265` RGB (`749,155` bytes)
  - `group_g_search_real/flutter/real_search_bar_crop.png`: `1110×98` RGBA (`18,897` bytes)
  - `group_g_search_real/flutter/real_search_mobile_bar.png`: `565×230` RGBA (`24,970` bytes)
  - `group_g_search_real/flutter/real_search_scope_strip.png`: `750×70` RGBA (`11,779` bytes)
  - `group_g_search_real/flutter/real_search_super_board.png`: `1150×216` RGBA (`27,023` bytes)
  - `group_g_search_real/flutter/real_search_workspace_left.png`: `1172×1209` RGBA (`199,972` bytes)

### 2.2 本轮固定对照原图（严禁跨组混比、严禁跨尺寸混比）

| 端型 | Flutter 真实基线（固定记录） | 尺寸与大小 | NSH 暗色原图 | 尺寸与大小 | 尺寸对齐说明 |
| --- | --- | --- | --- | --- | --- |
| 桌面端 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` | `1920×1209` RGBA (`281,246` bytes) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` | `2360×1520` RGBA (`381,081` bytes) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `1920×1209`） |
| 移动端 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` | `585×1209` RGBA (`136,971` bytes) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` | `780×1548` RGBA (`191,958` bytes) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `585×1209`） |

> 本轮未跨组混用 `group_search_shell_real/` 或其他搜索组截图；未覆盖 R213/R215E/R215F 既有四联图。

## 3. 执行命令、退出码与四联图指标

### 3.1 执行命令
```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_desktop_4panel.png" \
  "V29-R215K group_g_search_real Desktop (tab-search 1920x1209 vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_mobile_4panel.png" \
  "V29-R215K group_g_search_real Mobile (tab-search 585x1209 vs NSH 780x1548)"
```
- **退出码**: `0`

### 3.2 产出四联图与实测指标

| 端型 | 四联图路径 | 四联图尺寸与大小 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| 桌面端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_desktop_4panel.png` | `7740×1265` RGB (`1,588,336` bytes) | `17.36` | `56.5%` | `0` |
| 移动端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_mobile_4panel.png` | `2400×1265` RGB (`749,958` bytes) | `17.65` | `68.8%` | `0` |

## 4. Top 5 区域差异（`3×4` 网格 MAE 降序，本轮 Python 实测）

### 4.1 桌面端暗色 (`1920×1209`, 整体 `MAE=17.36`, `Match(<=12)=56.5%`)
1. `cell(3,1)` `x[640:1280] y[906:1209]`: `MAE=28.85`, `Match(<=12)=39.3%`
2. `cell(3,0)` `x[0:640] y[906:1209]`: `MAE=25.82`, `Match(<=12)=37.8%`
3. `cell(2,1)` `x[640:1280] y[604:906]`: `MAE=24.80`, `Match(<=12)=61.7%`
4. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=19.64`, `Match(<=12)=59.9%`
5. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=18.71`, `Match(<=12)=59.8%`

### 4.2 移动端暗色 (`585×1209`, 整体 `MAE=17.65`, `Match(<=12)=68.8%`)
1. `cell(3,0)` `x[0:195] y[906:1209]`: `MAE=39.33`, `Match(<=12)=39.6%`
2. `cell(3,1)` `x[195:390] y[906:1209]`: `MAE=26.08`, `Match(<=12)=34.8%`
3. `cell(2,0)` `x[0:195] y[604:906]`: `MAE=23.98`, `Match(<=12)=75.6%`
4. `cell(0,1)` `x[195:390] y[0:302]`: `MAE=19.92`, `Match(<=12)=63.1%`
5. `cell(0,0)` `x[0:195] y[0:302]`: `MAE=19.45`, `Match(<=12)=71.2%`

> 注：以上单元格 `Match(<=12)` 按像素平均 RGB 绝对差 `(dr+dg+db)/3 <= 12.0` 计算，与 `compare_parity.py` 整体指标口径一致（整体 `MAE` 桌面 `17.36` / 移动 `17.65` 与 `r213` / `r215e` / `r215f` 完全吻合，说明 `nsh_latest/assembled_demo_search_{desktop,mobile}_dark.png` 尚未更新自 `Dec 27 18:33`）。

## 5. 阻塞与剩余步骤

1. **无组内 harness 与无法自采新图**: `group_g_search_real/` 自身不含 `.tsx` / `.test.tsx` / `nsh.json` 零依赖 shim harness；且 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，无法通过 Zeron IPC 自采实时窗口截图。
2. **原生尺寸与数据基线不一致**: 现有 NSH 原图时间戳停留在 `Dec 27 18:33`，分辨率仍为桌面 `2360×1520` / 移动 `780×1548`，与 Flutter 基线（桌面 `1920×1209` / 移动 `585×1209`）存在原生尺寸差，且演示数据与 `~/.freya/` 真实历史存在差异。
3. **剩余步骤（供调度者跟进）**:
   - 在恢复 Zeron IPC 或宿主机桌面会话中，为 `group_g_search_real/` 建立独立零依赖 shim harness，按**严格同尺寸**（桌面 `1920×1209`、移动 `585×1209`）与同数据/同主题状态重采最新 NSH 原图。
   - 结合 `NSH-5` 与 `NSH-78` 完成动态主题色接入、栏宽与底部标签/顶栏偏移修复后，重跑四联图至 `Match(<=12) >= 95%` 再标 `VERIFIED`。

## 6. 边界核查

- **仅新增**:
  - `nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_desktop_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r215k_g_search_mobile_4panel.png`
  - `nsh/migration/handoffs/20261230-r215k_hel-parity-search-mobile2.md`
- 未修改任何源码、`vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）或其他截图组；未执行 `git commit`。
