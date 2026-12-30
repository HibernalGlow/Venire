# V29-R215G-HEL-PARITY-DETAIL-LIGHT 回执

- **日期**：2026-12-30
- **任务**：`V29-R215G-HEL-PARITY-DETAIL-LIGHT`（详情页浅色真实截图与 4-Panel 对照）
- **状态**：`PARTIAL`（已完成唯一同尺寸同极性 `780x1654` 浅色 Energy 4-Panel 实测：**`MAE=5.25`，`Match(<=12)=96.0%`**，达到 ≥95% 门禁；桌面主壳 `1920x1209` 与 `2560x1600` 因尺寸不匹配、Zeron IPC 未监听及 `/Volumes/BOX/rossi-target` 无权限未自采重跑，未跨尺寸混比）
- **核实截图组目录**：`nsh/migration/screenshots/group_detail_light_real/` **不存在**；按实际同主题组核实为 `nsh/migration/screenshots/group_detail_shell_real/`
- **新增四联图产物**：`nsh/migration/screenshots/group_detail_shell_real/compare/r215g_detail_energy_light_780x1654_4panel.png`（`3180x1710`，`499,824 bytes`）
- **边界遵守**：仅在 `group_detail_shell_real/compare/` 新增 1 张四联图并写入本回执；未改动任何源码、`vendor/`、`flutter/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有原图；未提交。

## 1. 命令与退出码记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| 二进制与 SSD 检查 | `ls -la /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh && ls -d /Volumes/BOX/rossi-target` | `1` | `nsh` 二进制存在（`87,965,952 bytes`, Dec 26 15:42）；`/Volumes/BOX/rossi-target: Operation not permitted` |
| 原图与历史产物尺寸核查 | `uv run --no-project --with pillow python -c "..."` | `0` | 核实 `group_detail_shell_real/`、`flutter_latest/`、`nsh_latest/`、`r215_hel_nsh80_detail_sidebar/` 全部详情页 PNG 尺寸 |
| 浅色 Energy 4-Panel（同尺寸） | `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py ".../flutter_latest/ptilo_detail_energy_light.png" ".../nsh_latest/ptilo_detail_energy_light.png" ".../group_detail_shell_real/compare/r215g_detail_energy_light_780x1654_4panel.png" "R215G Detail Energy Light (780x1654)"` | `0` | **`MAE=5.25, Match(<=12)=96.0%`**（原图均 `780x1654`，零缩放） |
| 分区与网格差异统计 | `uv run --no-project --with pillow --with numpy python - << 'EOF' ... EOF` | `0` | `Match(<=12)=96.1%`（numpy 三通道均值），`>40px=3.0%`；最高差异格 `r3c1`（MAE=`16.68`） |

## 2. 原图与四联图精确尺寸核查（严禁跨尺寸混比）

### A. 本轮同尺寸同极性可比配对（已出 4-Panel）

| 角色 | 路径 | 精确尺寸 | 平均亮度 | 文件大小 |
| --- | --- | --- | --- | --- |
| Flutter 基线 | `nsh/migration/screenshots/flutter_latest/ptilo_detail_energy_light.png` | `780x1654` (RGBA) | `186.6` | `123,764 bytes` |
| NSH 原图 | `nsh/migration/screenshots/nsh_latest/ptilo_detail_energy_light.png` | `780x1654` (RGBA) | `186.6` | `155,340 bytes` |
| 四联图输出 | `nsh/migration/screenshots/group_detail_shell_real/compare/r215g_detail_energy_light_780x1654_4panel.png` | `3180x1710` (RGB) | — | `499,824 bytes` |

- **MAE**：`5.25`
- **Match(<=12)**：`96.0%`（`compare_parity.py` 输出；numpy 逐像素三通道均值复算 `96.1%`）
- **>40px 差异占比**：`3.0%`
- 分带统计：Top (0–12%) MAE `4.81` / Match `96.8%`；Upper-Mid (12–40%) MAE `3.72` / Match `98.3%`；Mid (40–70%) MAE `6.79` / Match `94.7%`；Lower-Mid (70–88%) MAE `5.76` / Match `95.2%`；Bottom (88–100%) MAE `4.68` / Match `95.5%`

### B. 既有未混比候选（尺寸或预设不匹配，仅供核查留痕）

| 路径 | 精确尺寸 | 字节数 | 说明 |
| --- | --- | --- | --- |
| `group_detail_shell_real/nsh/detail_host_light.png` | `2560x1600` (RGBA) | `234,470` | 桌面宿主 `1280x800` @2x（`dockedLeft`），与 Flutter 桌面基线 `1920x1209` 尺寸不同 |
| `group_detail_shell_real/nsh/detail_host_light_floating.png` | `2560x1600` (RGBA) | `319,520` | 桌面宿主 `1280x800` @2x（`floatingCenter`），与 `1920x1209` 尺寸不同 |
| `group_detail_shell_real/compare/detail_docked_light_4panel.png` | `3180x1710` (RGB) | `632,736` | R205 历史产物，曾将 `780x1654` 移动基线与 `2560x1600` 桌面宿主跨尺寸比较，不作同尺寸验收 |
| `group_detail_shell_real/compare/detail_center_light_4panel.png` | `3180x1710` (RGB) | `786,371` | 同上 |
| `flutter_latest/ptilo_detail_real_light.png` | `780x1654` (RGBA) | `134,754` | Expressive 浅色基线；同预设 NSH `ptilo_detail_real_nsh_light.png` / `ptilo_detail_expressive_light.png` 为 `780x1544`（高度差 110px） |
| `flutter_latest/ptilo_detail_real_energy_light.png` | `780x1688` (RGBA) | `147,691` | 同预设 NSH `ptilo_detail_real_energy_light.png` 为 `780x1544`（高度差 144px） |
| `flutter_latest/ptilo/desktop/detail-*.png` | `1920x1209` (RGBA) | — | 暗色真实应用基线（无浅色桌面 `1920x1209` 基线） |
| `flutter_latest/ptilo/mobile/detail-*.png` | `585x1209` (RGBA) | — | 暗色真实应用基线（无浅色移动 `585x1209` 基线） |

## 3. Top 5 差异（基于 `r215g_detail_energy_light_780x1654_4panel.png` 目视 + 网格统计）

1. **标题与收藏按钮区（`r3c1 [195:390, 827:1102]`，MAE=`16.68`，Match=`88.1%`，>40px=`10.3%`）**：作品标题「晨雾中的白鹿精与玻璃花房」在 NSH 中字重略粗/字距略紧，叠加图呈双影；`已收藏` 按钮的 `♥` 图标在 Flutter 基线为缺字方框 `□`，NSH 为矢量红心且文字略有水平偏移。
2. **标签胶囊区（`r4c2 [390:585, 1102:1378]`，MAE=`10.59`，Match=`92.5%`，>40px=`6.6%`）**：选中态 `#玻璃花房` 右侧在 Flutter 为 `□`、NSH 为 `✓`；`#AI屏蔽` 与 `#明日方舟` 等胶囊内部文本存在轻微字重与垂直基线偏移。
3. **预览画布居中说明与图标（`r1c1 [195:390, 275:551]`，MAE=`8.33`，Match=`94.0%`，>40px=`4.9%`）**：画面预览占位中央的图层图标（Flutter `□` vs NSH 矢量叠层）与文字「晨雾中的白鹿精与玻璃花房 · P1」存在像素级水平偏移与字形差异。
4. **作者栏与操作图标行（`r3c0` MAE=`8.18` / `r3c2` MAE=`8.06`）**：Flutter 基线多处图标缺失呈 `□`（返回 `<`、图层、心形、留存、下载、全屏、右箭头 `>`），NSH 已渲染完整矢量图标；`白面鸮工房` / `@ptilopsis_lab` / `已关注` 仅有极轻字体渲染抗锯齿差异。
5. **顶部栏与底部信息栏（Top `4.81` / Bottom `4.68`）**：顶部「作品详情」「3P · 2400×3200」与底部「作品信息 2400×3200」存在细微字重与水平排版宽度偏移；整体浅色画布、卡片圆角、边框与背景亮度完全一致（双方平均亮度均为 `186.6`）。

## 4. 阻塞与剩余步骤

- **阻塞原因**：
  1. Zeron IPC 未监听（`127.0.0.1:27654`）。
  2. 当前会话访问 `/Volumes/BOX/rossi-target` 返回 `Operation not permitted`，无法在本地执行 `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target .../nsh test --target macos --offline DetailShellRealParity.test.tsx` 重采 `detail_host_light*.png`。
  3. 仓库中无浅色桌面 `1920x1209` 或浅色移动 `585x1209` 的 Flutter 基线截图（`flutter_latest/ptilo/{desktop,mobile}/` 均为暗色）。
- **剩余步骤**：
  1. 如需桌面端浅色宿主 `1:1` 验收，先在无沙盒环境补采 `1920x1209` 浅色 Flutter 基线，并将 `DetailShellRealParity.test.tsx` 视口对齐到同尺寸后重跑 `nsh test --target macos --offline` 与 `compare_parity.py`。
  2. 如需补齐 Expressive 浅色移动 `780x1654` 对照，将 `nsh_latest/ptilo_detail_real_nsh_light.png`（当前 `780x1544`）按 `780x1654` 重采后再生成 4-Panel。
