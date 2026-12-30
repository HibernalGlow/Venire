# V29-R215B-HEL-PARITY-DETAIL-DARK 回执

- **状态**：`PARTIAL / NOT VERIFIED`（已完成同尺寸同极性 `1800x1360` 宽屏暗色 4-Panel 实测；桌面主壳 `1920x1209` 与移动端暗色因既有原图尺寸/预设不一致、Zeron IPC 未监听及 `/Volumes/BOX/rossi-target` 权限受限，未跨尺寸/跨预设混比，不标为 `VERIFIED`）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_shell_real/`（并排查 `r215_hel_nsh80_detail_sidebar/` 与 `nsh_latest/detail_real_isolated/`）
- **新增四联图产物**：`nsh/migration/screenshots/group_detail_shell_real/compare/r215b_detail_wide_dark_4panel.png`（`7260x1416`，`670,845 bytes`）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 1 张四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list 2>&1 \|\| true` | `0`（原命令失败） | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| SSD Target 检查 | `ls -la /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh && ls -la /Volumes/BOX/rossi-target` | `0`（stderr 报拒） | NSH 二进制存在（`87,965,952 bytes`, Dec 26 15:42）；`/Volumes/BOX/rossi-target: Operation not permitted` |
| 尺寸与亮度核查 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | 完成全部 Flutter / NSH 暗色原图尺寸、平均亮度 `L`、字节数核对（见第 2 节） |
| 宽屏暗色 4-Panel（同尺寸） | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_real_wide_dark.png" ".../nsh_latest/ptilo_detail_real_wide_dark.png" ".../group_detail_shell_real/compare/r215b_detail_wide_dark_4panel.png" "R215B Detail Wide Dark (1800x1360)"` | `0` | **`MAE=13.58, Match(<=12)=48.4%`**（原图均 `1800x1360`，零缩放） |
| 分区差异统计 | `uv run --no-project --with pillow python - << 'EOF' ... EOF` | `0` | `>40px=5.3%`；顶栏 Match `2.6%`、中上 `69.5%`、中下 `61.2%`、底部 `11.9%` |

## 2. Flutter 基线与 NSH 原图精确尺寸核查（严禁跨尺寸/跨预设混比）

### A. 唯一同尺寸同极性可比配对（已出 4-Panel）

| 角色 | 路径 | 精确尺寸 | 平均亮度 `L` | 字节数 |
| --- | --- | --- | --- | --- |
| Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_real_wide_dark.png` | `1800x1360` | `36.5` | `161,059` |
| NSH 实图 | `nsh/migration/screenshots/nsh_latest/ptilo_detail_real_wide_dark.png` | `1800x1360` | `30.5` | `193,325` |
| 四联图输出 | `nsh/migration/screenshots/group_detail_shell_real/compare/r215b_detail_wide_dark_4panel.png` | `7260x1416` | — | `670,845` |

- **MAE**：`13.58`
- **Match(<=12)**：`48.4%`
- **>40px 差异占比**：`5.3%`

### B. 未混比的桌面主壳与移动端暗色候选（尺寸或预设不匹配）

| 路径 | 精确尺寸 | 平均亮度 `L` | 字节数 | 未混比原因 |
| --- | --- | --- | --- | --- |
| `flutter_latest/ptilo/desktop/detail-dockedLeft.png` | `1920x1209` | `44.8` | `2,816,429` | 对应 `group_detail_shell_real/nsh/detail_host_dark.png` 为 `2560x1600`（不同尺寸） |
| `flutter_latest/ptilo/desktop/detail-center.png` | `1920x1209` | `37.4` | `2,373,943` | 对应 `group_detail_shell_real/nsh/detail_host_dark_floating.png` 为 `2560x1600`（不同尺寸） |
| `group_detail_shell_real/nsh/detail_host_dark.png` | `2560x1600` | `26.5` | `235,335` | 由 `width: 1280, height: 800` @2x 采集，高于 `1920x1209` 基线 |
| `group_detail_shell_real/nsh/detail_host_dark_floating.png` | `2560x1600` | `41.0` | `320,962` | 同上 |
| `group_detail_shell_real/compare/detail_docked_dark_4panel.png` | `7740x1265` | `39.7` | `6,843,547` | 历史产物，内部曾把 `2560x1600` 缩放至 `1920x1209`，不可作同尺寸验收 |
| `group_detail_shell_real/compare/detail_center_dark_4panel.png` | `7740x1265` | `43.0` | `6,024,946` | 同上 |
| `nsh_latest/detail_real_isolated/detail_real_desktop_center_dark.png` | `1920x1208` | `65.3` | `319,684` | 高度少 1px（`1208` vs `1209`） |
| `nsh_latest/detail_real_isolated/detail_real_desktop_expanded_dark.png` | `1920x1208` | `41.4` | `336,114` | 高度少 1px（`1208` vs `1209`） |
| `flutter_latest/ptilo/mobile/detail-comments.png` | `585x1209` | `33.2` | `135,232` | 无 `585x1209` NSH 移动暗色图 |
| `flutter_latest/ptilo/mobile/detail-ranking.png` | `585x1209` | `43.7` | `405,677` | 同上 |
| `flutter_latest/ptilo_detail_real_dark.png` | `780x1654` | `31.9` | `136,097` | 同尺寸 NSH `ptilo_detail_energy_dark.png` 属 Energy 预设，不可跨预设混比；`ptilo_detail_real_nsh_dark.png` 为 `780x1544` |
| `flutter_latest/ptilo_detail_real_energy_dark.png` | `780x1688` | `43.7` | `150,565` | 对应 NSH `ptilo_detail_real_energy_dark.png` 为 `780x1544`（高度差 144px） |
| `r215_hel_nsh80_detail_sidebar/nsh/` | — | — | — | 目录为空 |

## 3. Top 5 差异（基于 `r215b_detail_wide_dark_4panel.png` `1800x1360` 实测）

1. **全局暗色背景与表面色基线偏移**：Flutter 为偏冷灰蓝暗底，NSH 为偏暖橄榄（`ptiloSage`）暗底；整图差约 13–15 灰阶，导致顶部栏（y=0..136）`Match(<=12)` 仅 **`2.6%`**（MAE=`15.26`），底部区（y=1088..1360）仅 **`11.9%`**（MAE=`15.20`）。
2. **选中标签高亮配色差异（左中 `标签 7` 区，x=0..900）**：选中态 `#玻璃花房 ✓` 在 Flutter 中为**青蓝色**填充/描边，在 NSH 中为**苔绿色**填充/描边；左半屏 MAE=`16.91`（Match=`41.0%`），明显高于右半屏 MAE=`10.26`（Match=`55.8%`）。
3. **操作胶囊配色差异**：评论区右上角「收起 ∧」与底部「∧ 收起详情」在 Flutter 中偏冷青灰蓝，在 NSH 中偏苔绿/橄榄色。
4. **标题与信息栏字重/垂直基线微差**：作品标题「晨雾中的白鹿精与玻璃花房」在 NSH 中加粗更重、字号略大；顶部「作品详情」、标签胶囊与信息行（`2400x3200` / `3.8w 浏览` / `4.2k 点赞` / `2.9k 收藏` / `12-18`）在 4× 差异图上呈双影轮廓。
5. **右侧 `画面预览 3` 占位区域底色与居中文字偏移**：右侧占位画布底色在 NSH 中略浅，居中文字「晨雾中的白鹿精与玻璃花房 · P1」水平/字形渲染与 Flutter 基线存在轻微偏移。

## 4. 解除阻塞的剩余步骤

1. 恢复 Zeron IPC（`127.0.0.1:27654`）并放行 `/Volumes/BOX/rossi-target` 读写权限，或使用可写 `CARGO_TARGET_DIR` 在无沙盒会话运行 `build/nsh/nsh-latest/bin/nsh test --target macos --offline`。
2. 对齐主基线分辨率后重新自采：桌面壳按 `1920x1209`（匹配 `flutter_latest/ptilo/desktop/detail-dockedLeft.png` / `detail-center.png`），移动端按 `585x1209` 或 `780x1654` 同预设基线采集。
3. 使用 `compare_parity.py` 补产桌面与移动同尺寸 4-Panel，核验 `MAE` / `Match(<=12)` ≥ 95% 后再更新 ledger 状态。
