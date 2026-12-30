# V29-R216C-HEL-PARITY-DETAIL-SUITE 回执

- **状态**：`PARTIAL / NOT VERIFIED`（已完成 3 组**同尺寸同主题** 4-Panel 套件产出与实测核对：**移动 Energy Light `780x1654`** `MAE=5.25, Match(<=12)=96.0%`、**移动 Energy Dark `780x1654`** `MAE=5.76, Match(<=12)=93.9%`、**桌面宽屏暗色 `1800x1360`** `MAE=13.58, Match(<=12)=48.4%`；**桌面浅色**缺同尺寸 Flutter 基线且沙盒阻止启动本地 dev server、Zeron IPC 未监听，无法自采最新桌面/移动 NSH 原图，严禁跨尺寸混比，**不得标为 `VERIFIED`**）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_shell_real/`（原任务路径 `group_detail_dark_real/` 不存在，按同主题真实截图组核实沿用 `group_detail_shell_real/`，与 `r215b` / `r215i` / `r215k` / `r215l` 一致）
- **本轮新增四联图（`r216c_*`）**：
  - 桌面暗色（`1800x1360`）：`nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_wide_dark_1800x1360_4panel.png`（`7260x1416`, `670,784B`）
  - 移动暗色（`780x1654`, Energy Dark）：`nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_energy_dark_780x1654_4panel.png`（`3180x1710`, `545,090B`）
  - 移动浅色（`780x1654`, Energy Light）：`nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_energy_light_780x1654_4panel.png`（`3180x1710`, `499,815B`）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 3 张 `r216c_*` 四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图/四联图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具列表 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（原命令失败） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 精确尺寸核查 | `sips -g pixelWidth -g pixelHeight`（批量 Python 脚本） | `0` | 核实全部 29 张详情页 Flutter / NSH 原图精确像素尺寸（见第 2 节） |
| 尝试自采 NSH 原图 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx` | `1` | `open("./DetailShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (358ms)`） |
| **桌面暗色 4-Panel（1800x1360）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_real_wide_dark.png" ".../nsh_latest/ptilo_detail_real_wide_dark.png" ".../group_detail_shell_real/compare/r216c_detail_wide_dark_1800x1360_4panel.png" "R216C Detail Wide Dark (1800x1360)"` | `0` | **`MAE=13.58, Match(<=12)=48.4%`** |
| **移动暗色 4-Panel（780x1654）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_dark.png" ".../nsh_latest/ptilo_detail_energy_dark.png" ".../group_detail_shell_real/compare/r216c_detail_energy_dark_780x1654_4panel.png" "R216C Detail Energy Dark (780x1654)"` | `0` | **`MAE=5.76, Match(<=12)=93.9%`** |
| **移动浅色 4-Panel（780x1654）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_light.png" ".../nsh_latest/ptilo_detail_energy_light.png" ".../group_detail_shell_real/compare/r216c_detail_energy_light_780x1654_4panel.png" "R216C Detail Energy Light (780x1654)"` | `0` | **`MAE=5.25, Match(<=12)=96.0%`** |
| 分段与热点计算 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 产出 3 组亮度、分段 MAE/Match 与 4×6 网格 Top 5 热点坐标（见第 3 节） |

## 2. Flutter 基线与 NSH 原图精确尺寸核查

### A. 本轮产出同尺寸同主题 4-Panel 对照（3/4 套件）

| 套件槽位 | Flutter 基线（固定记录） | NSH 原图 | 四联图输出 | 精确尺寸 | 平均亮度 `L` (FL / NS) | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- | ---: | ---: |
| 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_wide_dark.png`（`1800x1360`, `161,059B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png`（`1800x1360`, `193,325B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_wide_dark_1800x1360_4panel.png`（`7260x1416`, `670,784B`） | `1800x1360`（零缩放） | `36.5` / `30.5` | **`13.58`** | **`48.4%`** |
| 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_dark.png`（`780x1654`, `126,021B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_dark.png`（`780x1654`, `172,472B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_energy_dark_780x1654_4panel.png`（`3180x1710`, `545,090B`） | `780x1654`（零缩放） | `43.3` / `44.2` | **`5.76`** | **`93.9%`** |
| 移动浅色 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_light.png`（`780x1654`, `123,764B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_light.png`（`780x1654`, `155,340B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r216c_detail_energy_light_780x1654_4panel.png`（`3180x1710`, `499,815B`） | `780x1654`（零缩放） | `187.7` / `187.5` | **`5.25`** | **`96.0%`** |
| 桌面浅色 | **缺失同尺寸浅色 Flutter 基线** | `group_detail_shell_real/nsh/detail_host_light*.png`（`2560x1600`） | 未生成（严禁跨尺寸/跨极性混比） | — | — | — | — |

分段统计：
- **桌面暗色 `1800x1360`**：Top `y=0..136` `MAE=15.26 / Match=2.6%`；UpperMid `y=136..612` `MAE=13.62 / Match=69.5%`；LowerMid `y=612..1088` `MAE=12.14 / Match=61.2%`；Bottom `y=1088..1360` `MAE=15.20 / Match=11.9%`。
- **移动暗色 `780x1654`**：Top `y=0..165` `MAE=6.31 / Match=93.4%`；UpperMid `y=165..744` `MAE=3.60 / Match=97.8%`；LowerMid `y=744..1323` `MAE=6.07 / Match=93.9%`；Bottom `y=1323..1654` `MAE=8.71 / Match=87.5%`。
- **移动浅色 `780x1654`**：Top `y=0..165` `MAE=5.11 / Match=96.5%`；UpperMid `y=165..744` `MAE=3.38 / Match=98.5%`；LowerMid `y=744..1323` `MAE=5.85 / Match=94.9%`；Bottom `y=1323..1654` `MAE=7.57 / Match=93.4%`。

### B. 未混比原图清单（严禁跨尺寸/跨极性混比）

| 路径 | 精确尺寸 | 未混比原因 |
| --- | --- | --- |
| `flutter_latest/ptilo/desktop/detail-*.png`（含 `detail-center.png`、`detail-dockedLeft.png`） | `1920x1209` | 均为暗色；`group_detail_shell_real/nsh/detail_host_dark*.png` 为 `2560x1600`，`nsh_latest/detail_real_isolated/detail_real_desktop_*_dark.png` 为 `1920x1208`（少 1px） |
| `flutter_latest/ptilo/mobile/detail-comments.png` / `detail-ranking.png` | `585x1209` | 无 `585x1209` NSH 移动原图 |
| `flutter_latest/ptilo_detail_real_light.png` / `ptilo_detail_real_dark.png` | `780x1654` | 对应 `nsh_latest/ptilo_detail_real_nsh_*.png` / `ptilo_detail_expressive_*.png` 为 `780x1544`（高度差 110px） |
| `flutter_latest/ptilo_detail_real_energy_light.png` / `ptilo_detail_real_energy_dark.png` | `780x1688` | 对应 `nsh_latest/ptilo_detail_real_energy_*.png` 为 `780x1544`（高度差 144px） |
| `nsh_latest/assembled_demo_detail_dark.png` / `assembled_demo_mobile_detail_dark.png` | `2360x1520` / `780x1548` | 无同尺寸 Flutter 基线 |
| `group_detail_shell_real/nsh/detail_host_light*.png` | `2560x1600` | 无 `2560x1600` 桌面浅色 Flutter 基线 |

## 3. Top 5 差异热点实测（4×6 网格）

### A. 桌面宽屏暗色 `1800x1360`（`r216c_detail_wide_dark_1800x1360_4panel.png`）
1. `x=0..450, y=452..678`：`MAE=24.04, Match=32.0%`（左侧标题/元信息区字重、行高与全局暗底色偏叠加）
2. `x=0..450, y=0..226`：`MAE=22.42, Match=15.7%`（顶栏与左上区域冷灰蓝 vs 暖橄榄暗底系统色偏，Top 段整体 `Match=2.6%`）
3. `x=0..450, y=226..452`：`MAE=21.26, Match=59.5%`（标签胶囊排水平步进与选中配色差异）
4. `x=0..450, y=904..1130`：`MAE=18.80, Match=63.8%`（底部作品信息/统计行对齐微差）
5. `x=0..450, y=678..904`：`MAE=18.18, Match=36.1%`（评论与交互操作行基线微差及底色色偏）

### B. 移动 Energy Dark `780x1654`（`r216c_detail_energy_dark_780x1654_4panel.png`）
1. `x=195..390, y=825..1100`：`MAE=17.18, Match=86.8%`（标题与作者/操作区字重及字距差异）
2. `x=390..585, y=1100..1375`：`MAE=10.16, Match=90.9%`（标签胶囊文字基线与边框微差）
3. `x=195..390, y=275..550`：`MAE=8.98, Match=93.1%`（预览画布居中文字与中央图标偏移，背景本身一致）
4. `x=390..585, y=1375..1654`：`MAE=8.77, Match=80.8%`（底栏信息/操作行对齐微差）
5. `x=390..585, y=825..1100`：`MAE=8.58, Match=93.6%`（操作按钮垂直中心微差）

### C. 移动 Energy Light `780x1654`（`r216c_detail_energy_light_780x1654_4panel.png`）
1. `x=195..390, y=825..1100`：`MAE=16.61, Match=88.3%`（标题与操作区字重及步进重影）
2. `x=390..585, y=1100..1375`：`MAE=10.41, Match=92.5%`（底部标签胶囊排版基线微差）
3. `x=195..390, y=275..550`：`MAE=8.35, Match=94.0%`（预览画布居中文字与中央图标偏移，中上段整体 `Match=98.5%`）
4. `x=0..195, y=825..1100`：`MAE=8.11, Match=92.0%`（左侧作者信息与标题起点偏移）
5. `x=390..585, y=825..1100`：`MAE=8.06, Match=94.6%`（关注/操作按钮水平与基线对齐微差）

> 注：移动端 `780x1654` 明暗两张 Flutter 基线沿用前序 `r215i`/`r215k`/`r215l` 已核实的已知基线问题（`MaterialIcons` 未加载导致 `□` 豆腐块图标），属基线侧字体缺失而非 NSH 回归。

## 4. 阻塞与剩余步骤

1. **当前阻塞**：
   - Zeron IPC 未监听（`127.0.0.1:27654`），`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；
   - 当前终端沙盒阻止绑定本地回环端口，`nsh test --target macos --offline DetailShellRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`；
   - 桌面浅色缺同尺寸 Flutter 基线（现有 `flutter_latest/ptilo/desktop/detail-*.png` 均为暗色 `1920x1209`，`group_detail_shell_real/nsh/detail_host_light*.png` 为 `2560x1600`）。
2. **剩余步骤（解除上述环境阻塞后执行）**：
   - 补采桌面浅色真实 Flutter 基线（`1920x1209` 或 `2560x1600`），并在非沙盒 GUI 宿主终端 / 可用 Zeron IPC 中按同尺寸重采 NSH 四态原图；
   - 修复宽屏暗色 `1800x1360` 主题预设底色色偏（Top `Match=2.6%`），并在 Flutter 基线侧补齐 `MaterialIcons` 字体后复跑 `compare_parity.py`；
   - 4 组全部达标 `Match(<=12) >= 95%` 后再由 `coordinator` 更新 ledger。
