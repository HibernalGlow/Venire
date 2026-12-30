# V29-R215K-HEL-PARITY-DETAIL-DESKTOP2 回执

- **状态**：`PARTIAL / NOT VERIFIED`（已完成桌面宽屏暗色 `1800x1360` 与移动 Energy Dark `780x1654` 两组**同尺寸同主题**二轮 `r215k_*` 4-Panel 产出与实测核对；桌面主壳 `1920x1209` 与移动 `585x1209` 因沙盒阻止回环端口、Zeron IPC 未监听且 `/Volumes/BOX/rossi-target` 未在当前会话关联，无法自采最新 NSH 原图，严禁跨尺寸混比，**不得标为 `VERIFIED`**）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_shell_real/`（原任务路径 `group_detail_dark_real/` 不存在，按同主题真实截图组核实沿用 `group_detail_shell_real/`）
- **本轮新增四联图**：
  - 桌面宽屏暗色：`nsh/migration/screenshots/group_detail_shell_real/compare/r215k_detail_wide_dark_1800x1360_4panel.png`（`7260x1416`, `670,864` bytes）
  - 移动 Energy Dark：`nsh/migration/screenshots/group_detail_shell_real/compare/r215k_detail_energy_dark_780x1654_4panel.png`（`3180x1710`, `545,045` bytes）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 2 张 `r215k_*` 四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图/四联图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | ---: | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具列表 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (.../run): No such file or directory (os error 2)` |
| 外置 SSD 编译目录 | `ls -la /Volumes/BOX/rossi-target` | `1` | `ls: /Volumes/BOX/rossi-target: Operation not permitted`（未关联进当前会话） |
| 精确尺寸核查 | `python3 - << 'EOF' ... EOF`（PIL 批量读取） | `0` | 核实全部 Flutter / NSH 详情页原图精确尺寸与字节数（见第 2 节） |
| 尝试自采 NSH 截图 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DetailShellRealParity.test.tsx` | `1` | `open("./DetailShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`（`0 passed, 1 failed`） |
| **桌面暗色 4-Panel（1800x1360）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_real_wide_dark.png" ".../nsh_latest/ptilo_detail_real_wide_dark.png" ".../group_detail_shell_real/compare/r215k_detail_wide_dark_1800x1360_4panel.png" "R215K Detail Wide Dark (1800x1360)"` | `0` | **`MAE=13.58, Match(<=12)=48.4%`** |
| **移动暗色 4-Panel（780x1654）** | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_dark.png" ".../nsh_latest/ptilo_detail_energy_dark.png" ".../group_detail_shell_real/compare/r215k_detail_energy_dark_780x1654_4panel.png" "R215K Detail Energy Dark (780x1654)"` | `0` | **`MAE=5.76, Match(<=12)=93.9%`** |
| 分段与热点计算 | `python3 - << 'EOF' ... EOF`（NumPy/PIL 4×6 网格统计） | `0` | 产出桌面与移动分段 MAE/Match 与 Top 5 热点坐标（见第 3 节） |

## 2. Flutter 基线与 NSH 原图精确尺寸核查

### A. 本轮产出同尺寸 4-Panel 对照

| 组别 | Flutter 基线（固定记录） | NSH 原图 | 四联图输出 | 精确尺寸 | MAE | Match(<=12) | >40px 占比 |
| --- | --- | --- | --- | --- | ---: | ---: | ---: |
| 桌面宽屏暗色 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_wide_dark.png`（`1800x1360`, `161,059B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png`（`1800x1360`, `193,325B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r215k_detail_wide_dark_1800x1360_4panel.png`（`7260x1416`, `670,864B`） | `1800x1360`（零缩放） | **`13.58`** | **`48.4%`**（max-ch `48.38%` / mean-ch `49.05%`） | `4.16%` |
| 移动 Energy Dark | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_dark.png`（`780x1654`, `126,021B`） | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_dark.png`（`780x1654`, `172,472B`） | `nsh/migration/screenshots/group_detail_shell_real/compare/r215k_detail_energy_dark_780x1654_4panel.png`（`3180x1710`, `545,045B`） | `780x1654`（零缩放） | **`5.76`** | **`93.9%`**（max-ch `93.92%` / mean-ch `94.04%`） | `3.29%` |

分段统计：
- **桌面宽屏暗色 `1800x1360`**：Top `y=0..136` `MAE=15.26 / Match=2.6%`；UpperMid `y=136..612` `MAE=13.62 / Match=70.8%`；LowerMid `y=612..1088` `MAE=12.14 / Match=61.7%`；Bottom `y=1088..1360` `MAE=15.20 / Match=12.1%`。
- **移动 Energy Dark `780x1654`**：Top `y=0..165` `MAE=6.31 / Match=93.4%`；UpperMid `y=165..744` `MAE=3.60 / Match=97.9%`；LowerMid `y=744..1323` `MAE=6.07 / Match=94.1%`；Bottom `y=1323..1654` `MAE=8.71 / Match=87.6%`。

### B. 未混比原图清单（严禁跨尺寸混比）

| 角色 / 路径 | 精确尺寸 | 未混比原因 |
| --- | --- | --- |
| `flutter_latest/ptilo/desktop/detail-*.png`（12 张，含 `detail-center.png`、`detail-dockedLeft.png`、`detail-dockedRight.png` 等） | `1920x1209` | 组内 `group_detail_shell_real/nsh/detail_host_dark*.png` 为 `2560x1600`；`nsh_latest/detail_real_isolated/detail_real_desktop_*_dark.png` 为 `1920x1208`（少 1px） |
| `flutter_latest/ptilo/mobile/detail-comments.png` / `detail-ranking.png` | `585x1209` | 无 `585x1209` NSH 移动暗色原图 |
| `flutter_latest/ptilo_detail_real_dark.png` | `780x1654` | 对应 `nsh_latest/ptilo_detail_real_nsh_dark.png` / `ptilo_detail_expressive_dark.png` / `ptilo_detail_full_page_dark.png` 为 `780x1544`（高度差 110px） |
| `flutter_latest/ptilo_detail_real_energy_dark.png` | `780x1688` | 对应 `nsh_latest/ptilo_detail_real_energy_dark.png` 为 `780x1544`（高度差 144px） |
| `nsh_latest/assembled_demo_detail_dark.png` / `assembled_demo_mobile_detail_dark.png` | `2360x1520` / `780x1548` | 无同尺寸 Flutter 基线 |

## 3. Top 5 差异（基于本轮四联图目视与 4×6 网格热点实测）

### A. 桌面宽屏暗色 `1800x1360`（`r215k_detail_wide_dark_1800x1360_4panel.png`）
1. **全局主题底色色偏（冷灰蓝 vs 暖橄榄暗色）**：顶栏 `Match=2.6%`、底栏 `Match=12.1%`，整张背景与卡片底色在 Flutter（偏冷青灰暗底）与 NSH（偏暖橄榄暗底）之间存在系统性 RGB 偏移，直接拉低整体 `Match(<=12)` 至 `48.4%`。
2. **选中标签与右侧按钮配色不一致（青蓝 vs 苔绿）**：`#玻璃花房 ✓` 选中胶囊与评论区「收起 ^」按钮、底部「^ 收起详情」按钮在 Flutter 中为青蓝色，NSH 中为苔绿色/橄榄绿。
3. **标题与元信息区块重影（热点 #1 `x=0..450, y=453..680` `MAE=23.80`；热点 #2 `x=0..450, y=0..226` `MAE=22.42`）**：左侧「晨雾中的白面鸮与玻璃花房」标题、副标题及标签胶囊在 NSH 中字重/行高略有差异，叠图可见垂直与水平微错位。
4. **标签行与第二排胶囊水平步进偏移（热点 #3 `x=0..450, y=226..453` `MAE=21.42`）**：`#白面鸮`、`#厚涂`、`#明日方舟`、`#玻璃花房 ✓`、`#原创构图`、`#AI屏蔽` 宽度与字距差异导致差异图呈高亮粉红块。
5. **作品信息与评论区文本对齐微差（热点 #4 `x=0..450, y=906..1133` `MAE=18.73`；热点 #5 `x=0..450, y=680..906` `MAE=18.22`）**：`2400×3200`、`3.8w 浏览`、`4.2k 点赞` 及评论正文行距/基线存在轻微偏移；右侧绿底画面预览框内部几何高度一致，仅居中文字位置微偏。

### B. 移动 Energy Dark `780x1654`（`r215k_detail_energy_dark_780x1654_4panel.png`）
1. **作品标题与操作区字重/步进重影（热点 #1 `x=195..390, y=827..1102` `MAE=17.18`）**：主标题「晨雾中的白面鸮与玻璃花房」与副标题在 NSH 中字重更粗、字距略异，叠图出现明显双影。
2. **Flutter 基线自带豆腐块图标 `□`（字体缺失）**：顶栏返回键、预览中央图层图标、底栏分页图标、收藏/留存/分享/菜单及 `#玻璃花房` 勾选图标在 Flutter 左图中均渲染为 `□`，NSH 右图已正确渲染真实矢量图标。
3. **标签胶囊基线与边框微差（热点 #2 `x=390..585, y=1102..1378` `MAE=10.50`）**：`#玻璃花房 ✓`、`#明日方舟`、`#AI屏蔽` 胶囊内部排版基线与宽度微差产生粉红边缘。
4. **预览画布居中文字与中央图标偏移（热点 #3 `x=195..390, y=275..551` `MAE=8.95`）**：绿色预览卡底色本身高度一致（中上段整体 `Match=97.9%`），差异集中在居中文字与图标。
5. **底部信息与关注/操作栏垂直对齐（热点 #4 `x=390..585, y=827..1102` `MAE=8.58`；热点 #5 `x=390..585, y=1378..1654` `MAE=8.48`）**：「+ 关注」胶囊、作品信息行与 `2400×3200` 垂直中心存在细微位移。

## 4. 阻塞与剩余步骤

1. **当前阻塞**：
   - Zeron IPC 未监听（`127.0.0.1:27654`），`zeron tool list` 报 `ZERON_RUN_FILE` 不存在；
   - `client:run_command` 沙盒阻止启动本地回环 dev server，`nsh test --target macos --offline DetailShellRealParity.test.tsx` 报 `cannot start a dev server: Operation not permitted (os error 1)`；
   - `/Volumes/BOX/rossi-target` 在当前会话权限下返回 `Operation not permitted`。
2. **剩余步骤（解除上述环境阻塞后执行）**：
   - 在非沙盒 GUI 宿主终端 / 可用 Zeron IPC 中按桌面主壳 `1920x1209` 与移动端 `585x1209`（及 `780x1654`）重采 NSH 暗色原图；
   - 在 Flutter 基线侧补齐 `MaterialIcons` 字体后复跑 `compare_parity.py`；
   - 对齐桌面宽屏暗色主题预设色偏（冷灰蓝 vs 暖橄榄暗色及选中胶囊青蓝 vs 苔绿），复测达到 `Match(<=12) >= 95%` 后再由 `coordinator` 更新 ledger。
