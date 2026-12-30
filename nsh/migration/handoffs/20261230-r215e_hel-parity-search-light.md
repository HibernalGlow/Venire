# V29-R215E-HEL-PARITY-SEARCH-LIGHT 回执

- **任务**: `V29-R215E-HEL-PARITY-SEARCH-LIGHT`（搜索页浅色真实截图与 4-Panel 对照）
- **日期**: `2026-12-30`
- **目标目录**: `nsh/migration/screenshots/group_g_search_real/`
- **状态**: **已完成可执行核实与四联图产出 / 未标为 VERIFIED**（缺同主题浅色整页 Flutter 基线，且 `Match(<=12)` 均 `< 95%`；原生分辨率未完全一致）

## 1. Zeron CLI 与工具环境
- 命令: `/Users/glow/.local/zeron-cli/zeron status`（退出码 `0`）
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- NSH 二进制: `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh`（存在，87,965,952 bytes）
- `uv`: `/opt/homebrew/bin/uv`

## 2. 目录与原图精确尺寸核实

### 2.1 `nsh/migration/screenshots/group_g_search_real/` 现有资产
- **无**组内零依赖 shim harness（`.tsx` / `.test.tsx` / `nsh.json` 均不存在于该目录）。
- 现有文件尺寸:
  - `compare_desktop_full.png`: `7740×1265` (RGB)
  - `compare_mobile_full.png`: `2400×1265` (RGB)
  - `compare/g_search_desktop_4panel.png`: `7740×1265` (RGB，R213 产出)
  - `compare/g_search_mobile_4panel.png`: `2400×1265` (RGB，R213 产出)
  - `flutter/real_search_bar_crop.png`: `1110×98` (RGBA)
  - `flutter/real_search_mobile_bar.png`: `565×230` (RGBA)
  - `flutter/real_search_scope_strip.png`: `750×70` (RGBA)
  - `flutter/real_search_super_board.png`: `1150×216` (RGBA)
  - `flutter/real_search_workspace_left.png`: `1172×1209` (RGBA)

### 2.2 同主题浅色/暗色真实基线核实（严禁跨组混比）
- `flutter_latest/ptilo/desktop/` 与 `mobile/` 下均**无**浅色整页搜索看板基线（`tab-search.png` 与 `search-filter.png` 均为暗色）。
- 唯一同极性浅色真实 Flutter vs NSH 成对基线为顶部搜索栏局部裁剪图（宽高比严格 `4.8:1`，`2:1` 缩放关系）:
  - Flutter: `nsh/migration/screenshots/flutter_latest/ptilo_search_energy_light.png`（`1920×400`, RGBA）
  - NSH: `nsh/migration/screenshots/nsh_latest/ptilo_search_energy_light.png`（`960×200`, RGBA）
- `group_g_search_real/` 对应的暗色整页基线（`compare_desktop_full.png` / `compare_mobile_full.png` 同源）:
  - 桌面 Flutter: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png`（`1920×1209`, RGBA）
  - 桌面 NSH: `nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png`（`2360×1520`, RGBA，非同原生尺寸）
  - 移动 Flutter: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png`（`585×1209`, RGBA）
  - 移动 NSH: `nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png`（`780×1548`, RGBA，非同原生尺寸）
- 另注: `nsh/migration/screenshots/group_search_shell_real/` 虽含 `SearchShellRealParity.test.tsx` 与 `nsh/search_shell_light.png`（`2560×1600`, RGBA），但属独立组且无同构 Flutter 浅色整页基线（见 `20261230-r210_hel-parity-search-light.md`），本轮严格未跨组混比、未改写该目录。

## 3. 执行命令、退出码与四联图指标

均使用 `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py` 执行，整体退出码 **`0`**。为避免覆盖 R213 产物，本轮输出以 `r215e_` 前缀隔离保存于 `group_g_search_real/compare/`：

```bash
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_desktop_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_desktop_4panel.png" \
  "V29-R215E group_g_search_real Desktop (tab-search 1920x1209 dark vs NSH 2360x1520)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-search.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/assembled_demo_search_mobile_dark.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_mobile_4panel.png" \
  "V29-R215E group_g_search_real Mobile (tab-search 585x1209 dark vs NSH 780x1548)" && \
uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo_search_energy_light.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/nsh_latest/ptilo_search_energy_light.png" \
  "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_g_search_real/compare/r215e_search_energy_light_4panel.png" \
  "V29-R215E Search Energy Light (Flutter 1920x400 vs NSH 960x200)"
```

| 对照项 | 四联图路径 | Flutter 原图（尺寸） | NSH 原图（尺寸） | MAE | Match(<=12) | 退出码 |
| --- | --- | --- | --- | ---: | ---: | ---: |
| 桌面暗色整页（`group_g_search_real`） | `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_desktop_4panel.png` | `flutter_latest/ptilo/desktop/tab-search.png` (`1920×1209`) | `nsh_latest/assembled_demo_search_desktop_dark.png` (`2360×1520`) | `17.36` | `56.5%` | `0` |
| 移动暗色整页（`group_g_search_real`） | `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_mobile_4panel.png` | `flutter_latest/ptilo/mobile/tab-search.png` (`585×1209`) | `nsh_latest/assembled_demo_search_mobile_dark.png` (`780×1548`) | `17.65` | `68.8%` | `0` |
| **浅色搜索栏（Energy Light）** | `nsh/migration/screenshots/group_g_search_real/compare/r215e_search_energy_light_4panel.png` | `flutter_latest/ptilo_search_energy_light.png` (`1920×400`) | `nsh_latest/ptilo_search_energy_light.png` (`960×200`) | `5.97` | `92.7%` | `0` |

## 4. Top 5 差异（量化网格 + 热力图目视核实）

### 4.1 浅色搜索栏 Energy Light (`1920×400`, `4×2` 网格)
1. `cell(1,0)` `x[0:480] y[200:400]`: `MAE=15.13`, `Match(<=12)=85.1%` — 第 3 行「图源」/`Pixiv v`/黑底「全部」胶囊在 NSH 中整体偏右，50/50 叠图可见明显错位，`4× Diff` 呈品红高亮。
2. `cell(0,0)` `x[0:480] y[0:200]`: `MAE=12.31`, `Match(<=12)=86.6%` — 顶行「智能」模式胶囊、放大镜与「原创 风景」输入框内边距及水平起点偏右；第 2 行「存为预设」与标签芯片亦偏右。
3. `cell(1,1)` `x[480:960] y[200:400]`: `MAE=11.74`, `Match(<=12)=79.1%` — 第 3 行右侧范围胶囊（「插画」「漫画」「动图」「小说」）受左侧累积偏移影响同步右移。
4. `cell(0,1)` `x[480:960] y[0:200]`: `MAE=4.61`, `Match(<=12)=94.6%` — 第 2 行尾部标签芯片（`10000users入り ×` 等）宽度与字距细微差异。
5. `cell(0,3)` `x[1440:1920] y[0:200]`: `MAE=2.87`, `Match(<=12)=97.2%` — 最右「搜索」黑底胶囊边缘圆角、文字抗锯齿与清除 `×` 图标微差。

### 4.2 桌面暗色整页 (`1920×1209`, `3×4` 网格)
1. `cell(3,1)` `x[640:1280] y[906:1209]`: `MAE=28.85`, `Match(<=12)=11.3%` — 右下历史/置顶区因演示数据与 `~/.freya/` 真实历史差异及右栏宽差错位。
2. `cell(3,0)` `x[0:640] y[906:1209]`: `MAE=25.82`, `Match(<=12)=36.6%` — 左下标签分组条目内容与行高偏移。
3. `cell(2,1)` `x[640:1280] y[604:906]`: `MAE=24.80`, `Match(<=12)=14.6%` — 中部历史置顶卡片与芯片排布错位。
4. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=19.64`, `Match(<=12)=59.6%` — 顶栏标题、scope strip 与搜索栏图标/字号间距差异。
5. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=18.71`, `Match(<=12)=53.6%` — 搜索栏下沿及工具条芯片间距偏移。

### 4.3 移动暗色整页 (`585×1209`, `3×4` 网格)
1. `cell(3,0)` `x[0:195] y[906:1209]`: `MAE=39.33`, `Match(<=12)=38.5%` — 底部「通用」标签芯片文本与高度不一致。
2. `cell(3,1)` `x[195:390] y[906:1209]`: `MAE=26.08`, `Match(<=12)=34.1%` — 底部右侧标签芯片换行与宽度差异。
3. `cell(2,0)` `x[0:195] y[604:906]`: `MAE=23.98`, `Match(<=12)=75.1%` — 中下分组标题与条目内容不一致。
4. `cell(0,1)` `x[195:390] y[0:302]`: `MAE=19.92`, `Match(<=12)=59.7%` — 顶栏右侧徽标缺失及主题切换按钮差异。
5. `cell(0,0)` `x[0:195] y[0:302]`: `MAE=19.45`, `Match(<=12)=70.7%` — 顶栏返回/标题/图源条及右侧胶囊横向偏移。

## 5. 边界核查与剩余步骤
- **仅新增/改动**:
  - `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_desktop_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r215e_g_search_mobile_4panel.png`
  - `nsh/migration/screenshots/group_g_search_real/compare/r215e_search_energy_light_4panel.png`
  - `nsh/migration/handoffs/20261230-r215e_hel-parity-search-light.md`
- 未修改源码、`vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl` 或其他截图组；未执行 `git commit`。
- **剩余步骤（供调度者跟进）**:
  1. 补采 **Flutter 桌面 (`1920×1209`) 与移动 (`585×1209`) 浅色整页搜索看板** 真实基线，并在同尺寸同数据下用独立 shim harness 采集 NSH 浅色整页图。
  2. 针对 Energy Light 搜索栏 `cell(1,0)`/`cell(0,0)`/`cell(1,1)` 的左侧水平偏移（当前 `92.7%`，距 `95%` 仅差 `2.3%`），派源码修复卡对齐「智能」「图源」「Pixiv v」「全部」胶囊的起始边距与间距后重跑四联图。
