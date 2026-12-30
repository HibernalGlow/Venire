# V29-R215L-HEL-PARITY-SEARCH-DARK2 回执

- **任务**: `V29-R215L-HEL-PARITY-SEARCH-DARK2`（搜索页暗色二轮真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **截图组目录**: `nsh/migration/screenshots/group_g_search_real/`
- **关联任务卡**（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 核对）:
  - `NSH-5`: `[Group G] PtiloSearchWorkspace 对齐最新实机图重构（看板/筛选/本地榜/图源可见性/分栏）`（`status: In Progress`, `dependencies: []`, `assignee: ['@group-g']`, `milestone: m-0`）
  - `NSH-78`: `[视觉对照修复] 搜索页 PtiloSearchBoardView 接入动态主题色（消除 13 处硬编码橄榄绿/青色 Hex）`（`ordinal: 78000`, `status: To Do`, `dependencies: []`, `assignee: []`, `priority: high`）
- **状态**: **PARTIAL / 未标为 VERIFIED**（已完成精确尺寸核实、桌面/移动暗色二轮四联图重跑与 Top 5 差异量化；因 `group_g_search_real/` 无组内零依赖 shim harness、Zeron IPC 未监听、现有 NSH 暗色原图与 Flutter 基线原生尺寸不一致且 `Match(<=12) < 95%`，不得标为 `VERIFIED`）

## 1. 环境与 Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → 退出码 `0`
  - `nsh 0.11.1 (9b9260c)`

## 2. 目录核实与原图精确尺寸

### 2.1 `nsh/migration/screenshots/group_g_search_real/` 资产核查
- **组内 harness 检查**: 目录仅含 `compare/`、`flutter/`、`compare_desktop_full.png`、`compare_mobile_full.png`，**不存在**零依赖 shim harness（无 `.tsx` / `.test.tsx` / `nsh.json`）。
- **组内 Flutter 局部裁剪基线**（Pillow 实测）:
  - `flutter/real_search_bar_crop.png`: `1110×98` RGBA (`18,897` bytes)
  - `flutter/real_search_mobile_bar.png`: `565×230` RGBA (`24,970` bytes)
  - `flutter/real_search_scope_strip.png`: `750×70` RGBA (`11,779` bytes)
  - `flutter/real_search_super_board.png`: `1150×216` RGBA (`27,023` bytes)
  - `flutter/real_search_workspace_left.png`: `1172×1209` RGBA (`199,972` bytes)

### 2.2 本轮暗色二轮整页对照固定原图（严禁跨组混比、严禁跨尺寸混比）

| 端型 | Flutter 真实基线（固定记录） | 精确尺寸与大小 | NSH 暗色原图 | 精确尺寸与大小 | 尺寸对齐说明 |
| --- | --- | --- | --- | --- | --- |
| 桌面端 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` | `1920×1209` RGBA (`281,246` bytes) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` | `2360×1520` RGBA (`381,081` bytes) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `1920×1209`） |
| 移动端 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` | `585×1209` RGBA (`136,971` bytes) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` | `780×1548` RGBA (`191,958` bytes) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `585×1209`） |

> 未跨组混用独立目录 `nsh/migration/screenshots/group_search_shell_real/`；未覆盖既有 R213 / R215E / R215F / R215K 四联图。

## 3. 执行命令、退出码与四联图指标

### 3.1 执行命令

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_desktop_4panel.png" \
  "V29-R215L Search Dark2 Desktop (tab-search 1920x1209 vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_mobile_4panel.png" \
  "V29-R215L Search Dark2 Mobile (tab-search 585x1209 vs NSH 780x1548)"
```

- **退出码**: `0`

### 3.2 产出四联图与实测指标

| 端型 | 四联图路径 | 精确尺寸与大小 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| 桌面端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_desktop_4panel.png` | `7740×1265` RGB (`1,587,973` bytes) | `17.36` | `56.5%` | `0` |
| 移动端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_mobile_4panel.png` | `2400×1265` RGB (`749,765` bytes) | `17.65` | `68.8%` | `0` |

## 4. Top 5 区域差异（`3×4` 网格 MAE 降序，本轮 Pillow 实测）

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

> 口径：`Match(<=12)` 按像素平均 RGB 绝对差 `(dr+dg+db)/3 <= 12.0` 计算；桌面与移动整体指标与 `r215f` / `r215k` 完全一致，反映 `nsh_latest/assembled_demo_search_{desktop,mobile}_dark.png` 仍停留在 `Dec 27 18:33` 未重采。

## 5. 阻塞与剩余步骤

1. **无组内零依赖 shim harness & Zeron IPC 未监听**: `group_g_search_real/` 自身不含 `.tsx` / `.test.tsx` / `nsh.json`；且 `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`，本轮无法通过 Zeron IPC 自采最新窗口截图。
2. **原生尺寸与数据状态未对齐**: 现有 NSH 暗色原图仍为桌面 `2360×1520` / 移动 `780×1548`，与 Flutter 真实基线（桌面 `1920×1209` / 移动 `585×1209`）不一致，且 `Match(<=12)`（`56.5%` / `68.8%`）均低于 `95%` 门禁。
3. **剩余步骤（供调度者跟进）**:
   - 在恢复 Zeron IPC 或宿主机桌面会话中，为 `group_g_search_real/` 建立独立零依赖 shim harness（使用 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`），严格按同尺寸（桌面 `1920×1209` / 移动 `585×1209`）、同暗色主题与同数据状态重采 NSH 原图。
   - 推进 `NSH-5` 与 `NSH-78`（动态主题色接入、栏宽与底部标签/顶栏偏移修复）后，重跑 `compare_parity.py` 达到 `Match(<=12) >= 95%` 再更新为 `VERIFIED`。

## 6. 边界核查

- **仅新增**:
  - `nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_desktop_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r215l_g_search_mobile_4panel.png`
  - `nsh/migration/handoffs/20261230-r215l_hel-parity-search-dark2.md`
- 未修改任何源码、`vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）或其他截图组；未执行 `git commit`。
