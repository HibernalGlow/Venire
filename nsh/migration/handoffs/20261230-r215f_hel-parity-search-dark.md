# V29-R215F-HEL-PARITY-SEARCH-DARK 回执

- **任务**: `V29-R215F-HEL-PARITY-SEARCH-DARK`（搜索页暗色真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **截图组目录**: `nsh/migration/screenshots/group_g_search_real/`
- **关联任务卡**:
  - `NSH-5`（`backlog/tasks/nsh-5 - Group-G-PtiloSearchWorkspace-解除-zephyr-Rust-hook-阻塞并补齐整页基线.md`，`ordinal: 5000`，`status: In Progress`，`dependencies: []`）
  - `NSH-78`（`backlog/tasks/nsh-78 - 视觉对照修复-搜索页接入动态主题色消除硬编码橄榄绿青色.md`，`ordinal: 78000`，`status: To Do`，`dependencies: []`）
- **状态**: **PARTIAL / 未标为 VERIFIED**（已完成精确尺寸核实、桌面/移动暗色四联图重跑与 Top 5 差异量化；因 `group_g_search_real/` 无组内零依赖 shim harness、现有 NSH 原图与 Flutter 基线原生尺寸不一致且 `Match(<=12)` 均 `< 95%`，不标 `VERIFIED`）

## 1. 环境与 Zeron CLI 状态

- `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- NSH CLI: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → 退出码 `0`，`nsh 0.11.1 (9b9260c)`

## 2. 目录核实与原图精确尺寸

### 2.1 `nsh/migration/screenshots/group_g_search_real/` 资产
- **组内 harness 检查**: 无 `.tsx` / `.test.tsx` / `nsh.json` 零依赖 shim harness（仅存 `flutter/` 局部裁剪基线与 `compare/` 历史四联图）。
- **组内 Flutter 局部裁剪基线**:
  - `flutter/real_search_bar_crop.png`: `1110×98` (RGBA, 18,897 bytes)
  - `flutter/real_search_mobile_bar.png`: `565×230` (RGBA, 24,970 bytes)
  - `flutter/real_search_scope_strip.png`: `750×70` (RGBA, 11,779 bytes)
  - `flutter/real_search_super_board.png`: `1150×216` (RGBA, 27,023 bytes)
  - `flutter/real_search_workspace_left.png`: `1172×1209` (RGBA, 199,972 bytes)
- **历史整页对照产物**（未覆盖）:
  - `compare_desktop_full.png`: `7740×1265` (RGB)
  - `compare_mobile_full.png`: `2400×1265` (RGB)
  - `compare/g_search_desktop_4panel.png`: `7740×1265` (RGB，R213)
  - `compare/g_search_mobile_4panel.png`: `2400×1265` (RGB，R213)
  - `compare/r215e_g_search_desktop_4panel.png`: `7740×1265` (RGB，R215E)
  - `compare/r215e_g_search_mobile_4panel.png`: `2400×1265` (RGB，R215E)
  - `compare/r215e_search_energy_light_4panel.png`: `7740×456` (RGB，R215E)

### 2.2 本轮暗色整页对照固定原图（严禁与 `group_search_shell_real` 跨组混比）

| 端型 | Flutter 真实基线（固定记录） | 尺寸 | NSH 暗色原图 | 尺寸 | 尺寸对齐说明 |
| --- | --- | --- | --- | --- | --- |
| 桌面端 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png` | `1920×1209` (RGBA) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png` | `2360×1520` (RGBA) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `1920×1209`） |
| 移动端 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png` | `585×1209` (RGBA) | `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png` | `780×1548` (RGBA) | **非同原生尺寸**（脚本内 `LANCZOS` 缩放至 `585×1209`） |

> 独立组 `nsh/migration/screenshots/group_search_shell_real/` 含 `nsh/search_shell_dark.png`（`2560×1600`, RGBA），属另一截图组且尺寸同样不匹配 `1920×1209`，本轮未跨组混比、未修改该目录。

## 3. 执行命令、退出码与四联图指标

### 3.1 执行命令

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_desktop_4panel.png" \
  "V29-R215F Search Dark Desktop (tab-search 1920x1209 vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_mobile_4panel.png" \
  "V29-R215F Search Dark Mobile (tab-search 585x1209 vs NSH 780x1548)"
```

- **退出码**: `0`

### 3.2 产出四联图与实测指标

| 端型 | 四联图路径 | 四联图尺寸 | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | ---: | ---: | ---: |
| 桌面端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_desktop_4panel.png` | `7740×1265` (RGB) | `17.36` | `56.5%` | `0` |
| 移动端暗色 | `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_mobile_4panel.png` | `2400×1265` (RGB) | `17.65` | `68.8%` | `0` |

## 4. Top 5 区域差异（`3×4` 网格 MAE 降序）

### 4.1 桌面端暗色 (`1920×1209`, 整体 `MAE=17.36`, `Match(<=12)=56.5%`)
1. `cell(3,1)` `x[640:1280] y[906:1209]`: `MAE=28.85`, `Match(<=12)=11.3%` — 右下「搜索历史与置顶」区域受演示数据与 `~/.freya/` 真实历史差异及栏宽差影响。
2. `cell(3,0)` `x[0:640] y[906:1209]`: `MAE=25.82`, `Match(<=12)=36.6%` — 左下标签分组与列表条目内容及行高偏移。
3. `cell(2,1)` `x[640:1280] y[604:906]`: `MAE=24.80`, `Match(<=12)=14.6%` — 中部「搜索历史与置顶」卡片容器与芯片排布错位。
4. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=19.64`, `Match(<=12)=59.6%` — 顶栏标题、scope strip 与搜索栏图标/字号/间距差异。
5. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=18.71`, `Match(<=12)=53.6%` — 搜索栏下沿及工具条芯片间距偏移。

### 4.2 移动端暗色 (`585×1209`, 整体 `MAE=17.65`, `Match(<=12)=68.8%`)
1. `cell(3,0)` `x[0:195] y[906:1209]`: `MAE=39.33`, `Match(<=12)=38.5%` — 底部标签芯片文本与高度不一致。
2. `cell(3,1)` `x[195:390] y[906:1209]`: `MAE=26.08`, `Match(<=12)=34.1%` — 底部右侧标签芯片换行与宽度差异。
3. `cell(2,0)` `x[0:195] y[604:906]`: `MAE=23.98`, `Match(<=12)=75.1%` — 中下分组标题与条目内容不一致。
4. `cell(0,1)` `x[195:390] y[0:302]`: `MAE=19.92`, `Match(<=12)=59.7%` — 顶栏右侧徽标缺失与主题切换按钮差异。
5. `cell(0,0)` `x[0:195] y[0:302]`: `MAE=19.45`, `Match(<=12)=70.7%` — 顶栏返回/标题/图源条及右侧胶囊横向偏移。

## 5. 阻塞与剩余步骤

1. **未同原生尺寸重采**: `group_g_search_real/` 自身无零依赖 shim harness；且本轮环境中 Zeron CLI IPC（`127.0.0.1:27654`）未监听，历史同机记录（如 `r215d`）亦表明沙箱无法连接 `com.apple.hiservices-xpcservice` 拉起 WindowServer 实时截图。
2. **后续步骤**:
   - 在非沙盒宿主机桌面会话（或恢复 Zeron IPC 后）为 `group_g_search_real/` 补齐或复用独立零依赖 shim harness，按严格同尺寸（桌面 `1920×1209` / 移动 `585×1209`、同 `~/.freya/` 数据状态）重采暗色 NSH 整页原图。
   - 结合 `NSH-5` 与 `NSH-78` 对齐动态主题色、栏宽与顶栏/芯片间距后，重跑 `compare_parity.py` 达到 `Match(<=12) >= 95%` 再更新为 `VERIFIED`。

## 6. 边界核查

- **仅新增**:
  - `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_desktop_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r215f_g_search_mobile_4panel.png`
  - `nsh/migration/handoffs/20261230-r215f_hel-parity-search-dark.md`
- 未修改任何源码、`vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 或其他截图组；未执行 `git commit`。
