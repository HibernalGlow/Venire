# V29-R215-HEL-PARITY-FOLLOWING-LIGHT 回执

- **状态**：`BLOCKED`（**NOT VERIFIED** — 缺同极性浅色真实 Flutter Following 基线，且缺 NSH 移动端浅色实图；Zeron IPC 未监听，未跨极性/跨尺寸混比产出假 4-Panel）
- **目标截图组目录**：`nsh/migration/screenshots/group_following_light_real/`（目前不存在，未创建伪造对照产物）
- **既有相关目录**：
  - `nsh/migration/screenshots/group_following_shell_real/`
  - `nsh/migration/screenshots/r213d_hel_nsh79_following_topbar/`
  - `nsh/migration/screenshots/r54_neon_nsh38_parity_pass/`
  - `nsh/migration/screenshots/group_page_following/`
- **边界遵守**：仅新增本回执；未改动任何源码、`vendor/`、`flutter/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/` 及既有截图目录；未提交。

## 1. 环境与命令执行记录

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| Zeron 状态 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`；`IPC: not listening on 127.0.0.1:27654` |
| Zeron 工具探测 | `/Users/glow/.local/zeron-cli/zeron tool list` | `1` | `Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)` |
| 目录与基线扫描 | `ls` / `find` 扫描 `group_following_light_real/`、`flutter_latest/` 及全部 `*follow*` 截图 | `0` | `group_following_light_real/` 不存在；`flutter_latest/` 下无任何浅色 Following 基线 |
| 尺寸与极性核验 | `uv run --no-project --with pillow python ...` | `0` | 见第 2 节完整清单 |
| 4-Panel 生成（桌面/移动） | **未执行** | N/A | 严禁跨极性（Light vs Dark）或跨尺寸（`2560x1600` vs `1920x1209`）混比，未生成假 4-Panel |

## 2. 原图路径、精确尺寸与明暗极性核查

### Flutter 最新基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）

| 路径 | 尺寸 | 平均亮度 (`L`) | 极性 | 字节数 |
| --- | --- | --- | --- | --- |
| `flutter_latest/ptilo/desktop/tab-following.png` | `1920x1209` | `84.8` | **DARK** | `2,074,372` |
| `flutter_latest/ptilo/mobile/tab-following.png` | `585x1209` | `90.2` | **DARK** | `568,575` |
| `flutter_latest/ptilo/desktop/discover-following.png` | `1920x1209` | `109.9` | **DARK** | `5,799,660` |
| `flutter_latest/ptilo/mobile/discover-following.png` | `585x1209` | `96.7` | **DARK** | `1,511,463` |
| `flutter_latest/ptilo/desktop/detail-following.png` | `1920x1209` | `73.5` | **DARK** | `1,834,852` |

> 扫描 `flutter_latest/` 下全部 `*light*` 文件确认：**不存在桌面端或移动端的浅色 Following 基线**。

### 既有 NSH Following 实图

| 路径 | 尺寸 | 平均亮度 (`L`) | 极性 | 字节数 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `group_following_shell_real/nsh/following_shell_light.png` | `2560x1600` | `214.0` | **LIGHT** | `2,343,601` | 真实浅色渲染，但与 Flutter 基线尺寸(`1920x1209`)与极性(DARK)均不匹配 |
| `group_following_shell_real/nsh/following_shell_dark.png` | `2560x1600` | `62.0` | **DARK** | `2,338,985` | 深色 |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | **异常**：文件名标 `light`，但像素亮度与字节数均与 `following_desktop_dark.png` 完全一致，主题未切至浅色 |
| `r213d_hel_nsh79_following_topbar/nsh/following_desktop_dark.png` | `1920x1208` | `77.7` | **DARK** | `1,381,012` | 深色 |
| `r213d_hel_nsh79_following_topbar/nsh/following_mobile_dark.png` | `780x1544` | `81.8` | **DARK** | `890,900` | 深色移动端 |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_light.png` | `1920x1209` | `219.2` | **LIGHT** | `1,421,943` | 历史浅色桌面图（与 Flutter 尺寸相同，但缺 Flutter 浅色基线） |
| `r54_neon_nsh38_parity_pass/raw/following_desktop_dark.png` | `1920x1209` | `68.5` | **DARK** | `1,429,718` | 深色 |
| `r54_neon_nsh38_parity_pass/raw/following_mobile_dark.png` | `585x1209` | `110.0` | **DARK** | `808,077` | 深色移动端 |
| `group_page_following/nsh/following_desktop.png` | `1920x1210` | `33.1` | **DARK** | `183,160` | 早期深色桌面图 |
| `group_page_following/nsh/following_mobile.png` | `586x1210` | `40.6` | **DARK** | `131,248` | 早期深色移动图 |

> **不存在任何 NSH 移动端浅色（Mobile Light）Following 实图。**

- **四联图路径**：无（阻塞未生成）
- **MAE**：`N/A`
- **Match(<=12)**：`N/A`

## 3. 目视差异 Top 5（跨极性/跨尺寸参考，非同构验收结论）

对比 `group_following_shell_real/nsh/following_shell_light.png`（`2560x1600`, LIGHT）与唯一桌面端主基线 `flutter_latest/ptilo/desktop/tab-following.png`（`1920x1209`, DARK）：

1. **主题极性与尺寸不一致**：NSH 为浅色（`lum=214.0`, `2560x1600`），Flutter 基线为深色（`lum=84.8`, `1920x1209`），且 NSH 未含左侧导航栏与右侧作品详情分栏，Flutter 基线为三栏（侧边栏 + 关注动态流 + 右侧详情面板）。
2. **`r213d` 浅色截图未生效**：`r213d_hel_nsh79_following_topbar/nsh/following_desktop_light.png` 目视确认仍为深色，字节数（`1,381,012`）与 `following_desktop_dark.png` 完全相同，说明该 harness 内 `press("id:toggle-theme")` 后未完成浅色重绘。
3. **顶栏与工具条按钮组成差异**：NSH 顶栏右侧显示 `预置` 徽章及 2 个圆形按钮（刷新、更多），第二行工具条含 `全部`、`按画师分组`、`仅看未收藏`、`隐藏 AI`、筛选图标，最右侧为 `排序` 与 `信息流`；Flutter 基线顶栏右侧为 3 个按钮，工具条紧邻放置 `筛选`、`排序`、`信息流`。
4. **画师筛选栏与推荐画师卡视觉差异**：NSH 推荐画师卡右侧为实心绿/深色胶囊按钮（`+ 关注` / `已关注`），头像为纯色首字圆；Flutter 基线为描边/低对比胶囊按钮加箭头（`关注 >`）、真实头像，且推荐区右上角有 `30 位 →` 入口。
5. **时间分组与作品瀑布流差异**：NSH 显示 `今天 2` 时间分组标题与右侧 `瀑布流` 提示，并使用固定 2 列展示占位插画（底栏为深色遮罩配浅色文字与胶囊标签）；Flutter 基线在左侧 3 列瀑布流直接展示真实作品缩略图与心形/收藏计数，无 `今天` 标题及右侧空白留白。

## 4. 解除阻塞的剩余步骤

1. 在真机 / 无沙盒 macOS 会话采集 **Flutter Ptilo 浅色 Following 基线**（桌面与移动分别与 NSH 严格对齐，推荐桌面 `1920x1209`、移动 `585x1209` 或统一 `2560x1600` / `780x1612`），落盘至 `flutter_latest/ptilo/{desktop,mobile}/`。
2. 恢复 Zeron IPC（`127.0.0.1:27654`）或在无沙盒终端中，使用独立 `group_following_light_real/` 零依赖 shim harness 分别采集 **NSH 桌面浅色** 与 **NSH 移动浅色** 原图（并排查 `press("id:toggle-theme")` 后未触发浅色重绘的问题，直接以浅色初始 kv 启动更稳妥）：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline <Test>.test.tsx`
3. 同尺寸、同极性原图就绪后运行：
   `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light>" "<nsh_light>" "<out_4panel>" "<title>"`
4. 补齐桌面与移动 4-Panel、`MAE`、`Match(<=12)` 后再更新回执与 ledger。
