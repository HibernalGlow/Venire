# V29-R216E-HEL-PARITY-SEARCH-SUITE 回执

- **任务**: `V29-R216E-HEL-PARITY-SEARCH-SUITE`（搜索页明暗双主题 4-Panel 套件真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **截图组目录**: `nsh/migration/screenshots/group_g_search_real/`
- **关联任务卡**（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md` 核对）:
  - `NSH-5`: `[Group G] PtiloSearchWorkspace 对齐最新实机图重构（看板/筛选/本地榜/图源可见性/分栏）`（`ordinal: 5000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`, `assignee: ['@group-g']`）
  - `NSH-78`: `[视觉对照修复] 搜索页 PtiloSearchBoardView 接入动态主题色（消除 13 处硬编码橄榄绿/青色 Hex）`（`ordinal: 78000`, `dependencies: []`, `status: To Do`, `priority: high`）
- **状态**: **PARTIAL / BLOCKED（不得标为 `VERIFIED`）**
  - 已完成全部现有搜索基线与 NSH 原图精确尺寸/亮度核实、暗色桌面与暗色移动 4-Panel 新产物生成与 Top 5 差异量化。
  - **浅色桌面、浅色移动 2 组 4-Panel 缺失基线与 NSH 整页原图**，且 `group_g_search_real/` 内无零依赖 shim harness、Zeron IPC 未监听、`/Volumes/BOX/rossi-target` 在沙箱内 `Operation not permitted`，无法在当前会话自采新截图；暗色双端仍存在原生尺寸差异（`2360×1520` vs `1920×1209`、`780×1548` vs `585×1209`）且 `Match(<=12)` 低于 `95%`。

## 1. 环境与 Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）:
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`（退出码 `0`）: `nsh 0.11.1 (9b9260c)`
- `ls -ld /Volumes/BOX/rossi-target`（退出码 `1`）: `Operation not permitted`

## 2. 目录资产与原图精确尺寸核实

### 2.1 组内目录核实（严禁跨组混比）
- `nsh/migration/screenshots/group_g_search_real/` **不存在**零依赖 shim harness（无 `.tsx` / `.test.tsx` / `nsh.json`），仅含：
  - `compare/`（原有 11 张历史四联图，本轮新增 2 张 `r216e_*`）
  - `flutter/`（5 张局部裁剪基线图）
  - `compare_desktop_full.png`: `7740×1265` RGB (`1,587,569` bytes)
  - `compare_mobile_full.png`: `2400×1265` RGB (`749,155` bytes)
- 局部裁剪基线精确尺寸（Pillow 实测）:
  - `group_g_search_real/flutter/real_search_bar_crop.png`: `1110×98` RGBA (`mean_rgb=53.3`, `18,897` bytes)
  - `group_g_search_real/flutter/real_search_mobile_bar.png`: `565×230` RGBA (`mean_rgb=50.8`, `24,970` bytes)
  - `group_g_search_real/flutter/real_search_scope_strip.png`: `750×70` RGBA (`mean_rgb=44.2`, `11,779` bytes)
  - `group_g_search_real/flutter/real_search_super_board.png`: `1150×216` RGBA (`mean_rgb=46.5`, `27,023` bytes)
  - `group_g_search_real/flutter/real_search_workspace_left.png`: `1172×1209` RGBA (`mean_rgb=40.8`, `199,972` bytes)
- **未跨组混用说明**: 独立目录 `group_search_shell_real/` 含 `SearchShellRealParity.test.tsx`，但其产物为 `2560×1600`（`search_shell_dark.png` `mean_rgb=34.7`、`search_shell_light.png` `mean_rgb=238.1`、`search_shell_empty_reset_dark.png` `mean_rgb=26.2`），按规范未混入本组对照。

### 2.2 四组套件原图盘点

| 套件 | Flutter 真实基线 | 精确尺寸与亮度 | NSH 原图 | 精确尺寸与亮度 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 (`1920×1209`) | **缺失**（`flutter_latest/ptilo/desktop/*search*` 均为暗色） | - | **缺失**（`nsh_latest/ptilo_search_{energy,expressive}_light.png` 仅为 `960×200` 局部图） | - | **BLOCKED** |
| 浅色移动 (`585×1209`) | **缺失**（`flutter_latest/ptilo/mobile/*search*` 均为暗色） | - | **缺失** | - | **BLOCKED** |
| 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-search.png` | `1920×1209` RGBA (`mean_rgb=35.9`, `281,246` bytes) | `nsh_latest/assembled_demo_search_desktop_dark.png` | `2360×1520` RGBA (`mean_rgb=30.3`, `381,081` bytes) | 已跑（**非同原生尺寸**，`LANCZOS` 缩放） |
| 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-search.png` | `585×1209` RGBA (`mean_rgb=36.2`, `136,971` bytes) | `nsh_latest/assembled_demo_search_mobile_dark.png` | `780×1548` RGBA (`mean_rgb=31.4`, `191,958` bytes) | 已跑（**非同原生尺寸**，`LANCZOS` 缩放） |

## 3. 执行命令、退出码与四联图结果

### 3.1 执行命令

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r216e_search_desktop_dark_4panel.png" \
  "V29-R216E Search Desktop Dark (tab-search 1920x1209 vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r216e_search_mobile_dark_4panel.png" \
  "V29-R216E Search Mobile Dark (tab-search 585x1209 vs NSH 780x1548)"
```

- **退出码**: `0`

### 3.2 四联图产物与指标（`compare_parity.py` 输出口径）

| 套件 | 四联图路径 | 尺寸与大小 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| 浅色桌面 (`1920×1209`) | 未产出（缺浅色基线与 NSH 原图） | - | N/A | N/A | 未执行 |
| 浅色移动 (`585×1209`) | 未产出（缺浅色基线与 NSH 原图） | - | N/A | N/A | 未执行 |
| 暗色桌面 (`1920×1209`) | `nsh/migration/screenshots/group_g_search_real/compare/r216e_search_desktop_dark_4panel.png` | `7740×1265` RGB (`1,587,958` bytes) | `17.36` | `56.5%` | `0` |
| 暗色移动 (`585×1209`) | `nsh/migration/screenshots/group_g_search_real/compare/r216e_search_mobile_dark_4panel.png` | `2400×1265` RGB (`749,884` bytes) | `17.65` | `68.8%` | `0` |

## 4. Top 5 区域差异（`3×4` 网格 MAE 降序，本轮 Pillow 实测）

> 说明：单元格 `Match(<=12)` 按像素平均 RGB 绝对差 `(dr+dg+db)/3 <= 12.0` 计算；整体口径以 `compare_parity.py` 输出（桌面 `56.5%` / 移动 `68.8%`）为准。

### 4.1 暗色桌面 (`1920×1209`, `MAE=17.36`, `Match(<=12)=56.5%`)
1. `cell(3,1)` `x[640:1280] y[906:1209]`: `MAE=28.85`, `Match(<=12)=39.3%` — 右下「搜索历史与置顶」标签区因演示数据与 `~/.freya/` 真实历史差异及右侧栏宽不同导致整块偏移。
2. `cell(3,0)` `x[0:640] y[906:1209]`: `MAE=25.82`, `Match(<=12)=37.8%` — 左下标签分组与列表行高偏移。
3. `cell(2,1)` `x[640:1280] y[604:906]`: `MAE=24.80`, `Match(<=12)=61.7%` — 中部「搜索历史与置顶」容器与芯片排布错位。
4. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=19.64`, `Match(<=12)=59.9%` — 顶部标题、图源/scope strip 与搜索栏图标/字号/间距差异。
5. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=18.71`, `Match(<=12)=59.8%` — 搜索栏下沿及工具条芯片间距偏移。

### 4.2 暗色移动 (`585×1209`, `MAE=17.65`, `Match(<=12)=68.8%`)
1. `cell(3,0)` `x[0:195] y[906:1209]`: `MAE=39.33`, `Match(<=12)=39.6%` — 底部标签芯片文本与高度不一致（演示数据 vs `~/.freya/` 真实历史）。
2. `cell(3,1)` `x[195:390] y[906:1209]`: `MAE=26.08`, `Match(<=12)=34.8%` — 底部右侧标签芯片换行与宽度差异。
3. `cell(2,0)` `x[0:195] y[604:906]`: `MAE=23.98`, `Match(<=12)=75.6%` — 中下分组标题与条目内容不一致。
4. `cell(0,1)` `x[195:390] y[0:302]`: `MAE=19.92`, `Match(<=12)=63.1%` — 顶部栏右侧徽标与主题切换按钮/图标差异。
5. `cell(0,0)` `x[0:195] y[0:302]`: `MAE=19.45`, `Match(<=12)=71.2%` — 顶部返回箭头/标题/图源条及右侧胶囊横向偏移。

## 5. 阻塞与剩余步骤

1. **缺组内 harness、Zeron IPC 未监听、外部构建目录受限**：
   - `group_g_search_real/` 自身不含零依赖 shim harness。
   - `zeron status` 显示 `IPC: not listening on 127.0.0.1:27654`；`/Volumes/BOX/rossi-target` 在当前沙箱为 `Operation not permitted`。
2. **缺浅色 Flutter 基线与浅色整页 NSH 原图**：
   - `flutter_latest/ptilo/{desktop,mobile}/` 下全部 `*search*` PNG 均为暗色，无法产出严格同主题的浅色桌面（`1920×1209`）/ 浅色移动（`585×1209`）4-Panel。
3. **剩余解阻步骤（供调度者跟进）**：
   - 在具备 macOS GUI 与 `/Volumes/BOX/rossi-target` 写权限的终端中，为 `group_g_search_real/` 建立零依赖 shim harness 并按严格同尺寸（桌面 `1920×1209`、移动 `585×1209`）重采明暗双主题共 4 张 NSH 原图。
   - 从真实 `vendor/ptilo` 补采浅色桌面（`1920×1209`）与浅色移动（`585×1209`）Flutter 搜索页基线。
   - 结合 `NSH-5` / `NSH-78` 修复动态主题色与布局偏移后，重跑全部 4 组 `compare_parity.py` 达 `Match(<=12) >= 95%` 再标 `VERIFIED`。

## 6. 边界核查

- **仅新增**:
  - `nsh/migration/screenshots/group_g_search_real/compare/r216e_search_desktop_dark_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r216e_search_mobile_dark_4panel.png`
  - `nsh/migration/handoffs/20261230-r216e_hel-parity-search-suite.md`
- 未修改源码、`vendor/`、`.nsh/`、共享热点文件（`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`）或其他截图组；未执行 `git commit`。
