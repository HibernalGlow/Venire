# V29-R215I-HEL-PARITY-DETAIL-DARK2 回执

- **状态**：`PARTIAL / NOT VERIFIED`（已完成同尺寸同极性同预设 `780x1654` Energy Dark 移动端 4-Panel 二轮新增实测，并复核既有 `1800x1360` 宽屏暗色对照；桌面主壳 `1920x1209` 与 `585x1209` 移动端暗色因沙盒阻止回环端口及 `/Volumes/BOX/rossi-target` 权限受限，未跨尺寸/跨预设混比，不标为 `VERIFIED`）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_shell_real/`（`group_detail_dark_real/` 不存在，沿用一轮 R215B 同主题真实截图组）
- **本轮新增四联图**：`nsh/migration/screenshots/group_detail_shell_real/compare/r215i_detail_energy_dark_780x1654_4panel.png`（`3180x1710`，`544,980 bytes`）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 1 张四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（原命令失败） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| NSH / SSD 探测 | `ls -la /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh; ls -ld /Volumes/BOX/rossi-target` | `0`（stderr 报拒） | NSH 二进制存在（`87,965,952 bytes`, Dec 26 15:42）；`/Volumes/BOX/rossi-target: Operation not permitted` |
| 精确尺寸核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 核实全部 Flutter / NSH 暗色原图尺寸、模式、平均亮度与字节数（见第 2 节） |
| **二轮新增 4-Panel（同尺寸同预设）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_dark.png" ".../nsh_latest/ptilo_detail_energy_dark.png" ".../group_detail_shell_real/compare/r215i_detail_energy_dark_780x1654_4panel.png" "R215I Detail Energy Dark (780x1654)"` | `0` | **`MAE=5.76, Match(<=12)=93.9%`**（原图均 `780x1654`，零缩放） |
| 尝试自采 NSH 截图 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx` | `1` | `open("./DetailShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |
| 分区差异与热点统计 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 产出 `780x1654` 与 `1800x1360` 分段 MAE / Match / >40px 与 Top 6 网格热点 |

## 2. Flutter 基线与 NSH 原图精确尺寸核查

### A. 本轮新增同尺寸同预设对照（Energy Dark 移动端 `780x1654`）

| 角色 | 路径 | 精确尺寸 | 平均亮度 `L` | 字节数 |
| --- | --- | --- | --- | --- |
| Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_dark.png` | `780x1654` | `43.3` | `126,021` |
| NSH 实图 | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_dark.png` | `780x1654` | `44.2` | `172,472` |
| 四联图输出 | `nsh/migration/screenshots/group_detail_shell_real/compare/r215i_detail_energy_dark_780x1654_4panel.png` | `3180x1710` | — | `544,980` |

- **MAE**：`5.76`
- **Match(<=12)**：`93.9%`（`compare_parity.py` 输出；RGB 均值 `<=12` 口径为 `94.0%`，`>40` 占比 `3.3%`）
- **分段分布**：顶栏 `y=0..165` `Match=93.4%` (`MAE=6.31`)、中上 `y=165..744` `Match=97.9%` (`MAE=3.60`)、中下 `y=744..1323` `Match=94.1%` (`MAE=6.07`)、底部 `y=1323..1654` `Match=87.6%` (`MAE=8.71`)

### B. 既有宽屏暗色同尺寸对照复核（R215B，`1800x1360`）

| 角色 | 路径 | 精确尺寸 | 平均亮度 `L` | 字节数 |
| --- | --- | --- | --- | --- |
| Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_wide_dark.png` | `1800x1360` | `36.5` | `161,059` |
| NSH 实图 | `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png` | `1800x1360` | `30.5` | `193,325` |
| 既有四联图 | `nsh/migration/screenshots/group_detail_shell_real/compare/r215b_detail_wide_dark_4panel.png` | `7260x1416` | — | `670,845` |

- **MAE**：`13.58`；**Match(<=12)**：`48.4%`（RGB 均值口径 `49.0%`，`>40` 占比 `4.2%`）
- **分段分布**：顶栏 `Match=2.6%` (`MAE=15.26`)、中上 `Match=70.8%` (`MAE=13.62`)、中下 `Match=61.7%` (`MAE=12.14`)、底部 `Match=12.1%` (`MAE=15.20`)

### C. 未混比候选清单（严禁跨尺寸/跨预设混比）

| 路径 | 精确尺寸 | 未混比原因 |
| --- | --- | --- |
| `flutter_latest/ptilo/desktop/detail-dockedLeft.png` / `detail-center.png` | `1920x1209` | 既有 `group_detail_shell_real/nsh/detail_host_dark*.png` 为 `2560x1600`；`nsh_latest/detail_real_isolated/detail_real_desktop_*_dark.png` 为 `1920x1208`（少 1px） |
| `flutter_latest/ptilo/mobile/detail-comments.png` / `detail-ranking.png` | `585x1209` | 无 `585x1209` NSH 移动暗色原图 |
| `flutter_latest/ptilo_detail_real_dark.png` | `780x1654` | 对应 `nsh_latest/ptilo_detail_real_nsh_dark.png` / `ptilo_detail_expressive_dark.png` / `ptilo_detail_full_page_dark.png` 均为 `780x1544`（高度差 110px） |
| `flutter_latest/ptilo_detail_real_energy_dark.png` | `780x1688` | 对应 `nsh_latest/ptilo_detail_real_energy_dark.png` 为 `780x1544`（高度差 144px） |

## 3. Top 5 差异（基于本轮新增 `r215i_detail_energy_dark_780x1654_4panel.png` 实测与目视检查）

1. **作品标题与操作区字重/步进重影（最大热点 `x=195..390, y=827..1033`，MAE=`22.28`）**：作品标题「晨雾中的白面鸮与玻璃花房」及 `2400×3200` 在 NSH 中字重更粗、水平字距与 Flutter 基线略异，4× 差异图呈明显双影。
2. **Flutter 基线自带豆腐块图标 `□`（字体未加载）**：左图顶栏返回键、预览中央图标、底栏分页图标、收藏/留存/分享/菜单按钮以及 `#玻璃花房` 右侧勾选图标全部渲染为 `□`；NSH 右图已正确渲染真实矢量图标，这部分差异属基线字体缺失而非 NSH 回归。
3. **底部标签胶囊文字基线与图标偏移（热点 `x=390..585, y=1240..1447`，MAE=`12.73`；`x=585..780, y=1240..1447`，MAE=`9.34`）**：`#白面鸮`、`#厚涂`、`#明日方舟`、`#玻璃花房 ✓`、`#AI屏蔽` 胶囊内部排版基线与宽度微差导致边缘出现高亮差异线。
4. **作者卡与按钮垂直对齐微差（`x=0..195 / 390..585, y=827..1033`，MAE=`10.02` / `10.73`）**：「白面鸮工房」与 `@ptilopsis_lab`、「+ 关注」胶囊按钮、收藏/留存操作栏文字及图标垂直中心存在细微位移。
5. **预览画布居中提示文案偏移（`x=195..390, y=413..620`，MAE=`9.62`）**：预览绿色卡片背景本身与基线高度一致（中上段整体 Match 达 **`97.9%`**），差异集中在居中文字「晨雾中的白面鸮与玻璃花房 · P1」与中央图标位置。

> 注：宽屏暗色 `1800x1360`（`r215b_detail_wide_dark_4panel.png`）Top 5 差异仍以**全局冷灰蓝 vs 暖橄榄暗底色偏**（顶栏 `Match=2.6%`）及**选中标签青蓝 vs 苔绿配色差**为主，热点集中在 `x=0..450, y=170..340`（MAE=`30.28`）。

## 4. 阻塞与后续步骤

1. **当前阻塞**：
   - Zeron IPC 未监听（`127.0.0.1:27654`），`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；
   - `client:run_command` 沙盒无网络/回环端口权限，`nsh test --target macos --offline` 启动本地 dev server 报 `Operation not permitted (os error 1)`；
   - `/Volumes/BOX/rossi-target` 在当前会话权限下返回 `Operation not permitted`。
2. **剩余步骤（解除上述环境阻塞后执行）**：
   - 在可监听本地回环端口与可写 `CARGO_TARGET_DIR` 的终端/Zeron IPC 会话中，按桌面基线 `1920x1209` 与移动基线 `585x1209` / `780x1654` 重采 NSH 暗色截图；
   - 重新运行 `compare_parity.py` 生成桌面主壳与移动端同尺寸 4-Panel，并在 Flutter 侧补齐 `MaterialIcons` 字体后复测，达标 `Match(<=12) >= 95%` 后再由 coordinator 更新 ledger。
