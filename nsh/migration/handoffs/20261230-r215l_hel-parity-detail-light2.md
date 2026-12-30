# V29-R215L-HEL-PARITY-DETAIL-LIGHT2 回执

- **状态**：`PARTIAL / NOT VERIFIED`（已完成移动端 Energy Light `780x1654` **同尺寸同主题**二轮 `r215l_*` 4-Panel 产出与实测核对，实测 **`MAE=5.25, Match(<=12)=96.0%`**；桌面浅色无同尺寸 Flutter 基线且沙盒阻止启动本地 dev server、Zeron IPC 未监听，无法自采最新桌面/移动浅色 NSH 原图，严禁跨尺寸混比，**不得标为 `VERIFIED`**）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_shell_real/`（原任务路径 `group_detail_light_real/` 不存在，按同主题真实截图组核实沿用 `group_detail_shell_real/`，与 `r205` / `r215b` / `r215i` / `r215k` 一致）
- **本轮新增四联图**：`nsh/migration/screenshots/group_detail_shell_real/compare/r215l_detail_energy_light_780x1654_4panel.png`（`3180x1710`, `499,646` bytes）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 1 张 `r215l_*` 四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图/四联图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（原命令失败） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 精确尺寸与亮度核查 | `python3 - << 'EOF' ... EOF`（PIL 批量读取） | `0` | 核实全部详情页 Flutter / NSH 原图精确尺寸、平均亮度 `L` 与字节数（见第 2 节） |
| 尝试自采 NSH 原图 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx` | `1` | `open("./DetailShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed (638ms)`） |
| **移动浅色 4-Panel（780x1654）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_light.png" ".../nsh_latest/ptilo_detail_energy_light.png" ".../group_detail_shell_real/compare/r215l_detail_energy_light_780x1654_4panel.png" "R215L Detail Energy Light (780x1654)"` | `0` | **`MAE=5.25, Match(<=12)=96.0%`** |
| 分段与热点计算 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 产出分段 MAE/Match 与 4×6 网格 Top 6 热点坐标（见第 3 节） |

## 2. Flutter 基线与 NSH 原图精确尺寸核查

### A. 本轮产出同尺寸同主题 4-Panel 对照（移动端 Energy Light `780x1654`）

| 组别 | Flutter 基线（固定记录） | NSH 原图 | 四联图输出 | 精确尺寸 | MAE | Match(<=12) | >40px 占比 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| 移动 Energy Light | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_light.png`（`780x1654`, `L=187.7`, `123,764B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_light.png`（`780x1654`, `L=187.5`, `155,340B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r215l_detail_energy_light_780x1654_4panel.png`（`3180x1710`, `499,646B`） | `780x1654`（零缩放） | **`5.25`**（`5.2529`） | **`96.0%`**（max-ch `96.04%` / mean-ch `96.15%`） | `2.98%` |

分段统计（`780x1654`）：
- Top `y=0..165`：`MAE=5.11`, `Match(<=12)=96.5%`
- UpperMid `y=165..744`：`MAE=3.38`, `Match(<=12)=98.5%`
- LowerMid `y=744..1323`：`MAE=5.85`, `Match(<=12)=94.9%`
- Bottom `y=1323..1654`：`MAE=7.57`, `Match(<=12)=93.4%`

### B. 未混比浅色/桌面原图清单（严禁跨尺寸或跨极性混比）

| 角色 / 路径 | 精确尺寸 | 平均亮度 `L` | 未混比原因 |
| --- | --- | ---: | --- |
| `flutter_latest/ptilo_detail_real_light.png` | `780x1654` | `237.3` | 对应 `nsh_latest/ptilo_detail_real_nsh_light.png` / `ptilo_detail_expressive_light.png` 为 `780x1544`（高度差 110px） |
| `flutter_latest/ptilo_detail_real_energy_light.png` | `780x1688` | `210.5` | 对应 `nsh_latest/ptilo_detail_real_energy_light.png` 为 `780x1544`（高度差 144px） |
| `group_detail_shell_real/nsh/detail_host_light.png` | `2560x1600` | `224.3` | 无 `2560x1600` 桌面浅色 Flutter 基线 |
| `group_detail_shell_real/nsh/detail_host_light_floating.png` | `2560x1600` | `199.6` | 无 `2560x1600` 桌面浅色 Flutter 基线 |
| `flutter_latest/ptilo/desktop/detail-*.png`（12 张） | `1920x1209` | `29.9..73.5` | 均为暗色主题，无浅色桌面基线 |

## 3. Top 5 差异（基于本轮四联图目视与 4×6 网格热点实测）

1. **作品标题与作者/操作区字重及步进重影（热点 #1 `x=195..390, y=827..1102`, `MAE=16.68`, `Match=88.0%`；热点 #4 `x=0..195, y=827..1102`, `MAE=8.18`, `Match=91.8%`）**：主标题「晨雾中的白面鸮与玻璃花房」在 NSH 中字重偏粗、水平字距与 Flutter 基线略有差异，叠图可见明显双影。
2. **Flutter 基线自身缺失 MaterialIcons 字体（豆腐块 `□`）**：顶栏返回键、预览中央图层图标、底栏分页图标、作者行右箭头、收藏/留存/分享/菜单图标，以及 `#玻璃花房` 勾选图标在 Flutter 左图均渲染为 `□`，NSH 右图已正确渲染真实矢量图标；此项属基线字体缺失而非 NSH 回归。
3. **底部标签胶囊文字基线与边框微差（热点 #2 `x=390..585, y=1102..1378`, `MAE=10.59`, `Match=92.3%`）**：`#白面鸮`、`#厚涂`、`#明日方舟`、`#玻璃花房 ✓`、`#AI屏蔽` 胶囊内部排版基线与宽度微差导致边缘产生高亮差异线。
4. **预览画布居中文字与图标偏移（热点 #3 `x=195..390, y=275..551`, `MAE=8.33`, `Match=94.0%`；热点 #6 `x=390..585, y=275..551`, `MAE=6.97`, `Match=95.3%`）**：绿色预览卡底色本身高度一致（中上段整体 `Match=98.5%`），差异集中在居中文字「晨雾中的白面鸮与玻璃花房 · P1」与中央图标位置。
5. **操作栏与底部「作品信息」行水平对齐微差（热点 #5 `x=390..585, y=827..1102`, `MAE=8.06`, `Match=94.6%`）**：「已关注」/「已留存」/「已收藏」及底部 `2400×3200` 文本行基线存在细微位移。

## 4. 阻塞与剩余步骤

1. **当前阻塞**：
   - Zeron IPC 未监听（`127.0.0.1:27654`），`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；
   - 当前终端沙盒阻止绑定本地回环端口，`nsh test --target macos --offline DetailShellRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`；
   - `flutter_latest/ptilo/desktop/detail-*.png` 均为暗色，缺少同尺寸桌面浅色 Flutter 基线，无法在不跨尺寸/跨极性前提下产出桌面浅色 4-Panel。
2. **剩余步骤（解除上述阻塞后执行）**：
   - 补采桌面浅色真实 Flutter 基线（`1920x1209` 或 `2560x1600`），并在非沙盒 GUI 宿主终端 / 可用 Zeron IPC 中按同尺寸重采 `group_detail_shell_real/nsh/detail_host_light*.png`；
   - 对 `flutter_latest/ptilo_detail_energy_light.png` 补齐 `MaterialIcons` 字体后复跑 `compare_parity.py` 确认无字体缺失干扰，并对齐桌面浅色后由 `coordinator` 更新 ledger。
