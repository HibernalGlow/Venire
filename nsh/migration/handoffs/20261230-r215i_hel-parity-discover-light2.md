# V29-R215I-HEL-PARITY-DISCOVER-LIGHT2（Discover 浅色二轮真实截图与 4-Panel 对照回执）

- **时间**: 2026-12-30
- **分组目录**: `nsh/migration/screenshots/group_discover_shell_real/`
- **状态**: `BLOCKED`（**缺 Evidence，严禁标为 `VERIFIED`**）
- **边界确认**: 仅新增本回执，未修改源码、`vendor/`、`.nsh/`、共享热点文件或已有截图；未执行 `git add/commit/push`。

## 1. 基线与组内资产精确尺寸核实

### 组内现有 PNG（`group_discover_shell_real/`）

| 相对路径 | 尺寸 | 模式 | `mean_rgb` | 主题极性 |
| --- | --- | --- | --- | --- |
| `nsh/discover_shell_dark.png` | `1280×800` | `RGBA` | `89.5` (R=89.4 G=93.4 B=85.7) | Dark |
| `nsh/discover_shell_light.png` | `1280×800` | `RGBA` | `193.7` (R=194.3 G=198.5 B=188.2) | Light |
| `compare/discover_dark_4panel.png` | `7740×1265` | `RGB` | `96.2` | Dark 四联图（前轮产物，画布按 `1920×1209`） |

### Flutter 真实基线核实（`flutter_latest/ptilo/{desktop,mobile}/`）

| 平台 | 文件名 | 尺寸 | 模式 | `mean_rgb` | 主题极性 |
| --- | --- | --- | --- | --- | --- |
| 桌面 | `flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `101.7` (R=102.3 G=102.7 B=100.2) | Dark |
| 桌面 | `discover-{edit,following,latest,ranking,recommend}.png` | `1920×1209` | `RGBA` | Dark | Dark |
| 移动 | `flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `94.1` (R=93.6 G=98.1 B=90.5) | Dark |
| 移动 | `discover-{edit,following,latest,ranking,recommend}.png` | `585×1209` | `RGBA` | Dark | Dark |

- **关键缺口**：`flutter_latest/ptilo/desktop/`（84 张）与 `flutter_latest/ptilo/mobile/`（73 张）内均**无浅色 Discover 基线**；组内 `nsh/` 下也**无 `1920×1209` 桌面或 `585×1209` 移动 NSH 原图**。
- **跨组排查（仅记录，严禁混比）**：`r54_neon_nsh38_parity_pass/raw/discover_desktop_light.png`（`1920×1209`, `mean_rgb=205.3`）与 `batch1/02_ptilo_discover_energy_light.png`（`1280×800`, `mean_rgb=186.3`）属于其他分组产物，遵循「勿跨组混比 / 勿跨尺寸混比 / 勿跨极性混比」约束未引入本组对比。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 695)，`IPC: not listening on 127.0.0.1:27654` |
| `python3 -c '...PIL Image size & mean_rgb...'` | `0` | 确认 `group_discover_shell_real` 与 `flutter_latest/ptilo/{desktop,mobile}` 全部精确尺寸与亮度极性 |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx`（`RequiresNetworkAccess: true`） | `9`（60s 超时失败后手动终止） | `PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light)` 失败：`open("./DiscoverShellR215Desktop.tsx"): the host did not connect in 60 s`；stderr 报 `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice`（沙箱无 macOS GUI WindowServer/XPC） |
| `compare_parity.py` 浅色桌面/移动四联图 | 未执行 | 缺同尺寸同极性浅色 Flutter 基线及 `1920×1209` / `585×1209` NSH 浅色原图，严禁跨尺寸/跨极性混比 |

## 3. 原图、四联图路径与指标

- **桌面浅色 4-Panel**：未产出（缺 `1920×1209` Flutter 浅色基线与 `nsh/r215_discover_desktop_light_1920x1209.png`）
- **移动浅色 4-Panel**：未产出（缺 `585×1209` Flutter 浅色基线与 `nsh/r215_discover_mobile_light_585x1209.png`）
- **MAE / Match(<=12)**：`N/A`（无有效同尺寸同极性成对原图）

## 4. Top 5 视觉与结构差异（目视核对 `nsh/discover_shell_light.png` `1280×800` 与 `flutter_latest/ptilo/desktop/tab-discover.png` `1920×1209`）

1. **主题极性与视口尺寸不一致**：NSH 现图 `discover_shell_light.png` 为浅色 `1280×800`（`mean_rgb=193.7`），Flutter 基线 `tab-discover.png` 为深色 `1920×1209`（`mean_rgb=101.7`）。
2. **外层左侧导航栏缺失**：Flutter `tab-discover.png` 含左侧约 `64px` 垂直图标导航栏（含底部头像、快捷设置与侧栏切换入口），NSH `discover_shell_light.png` 仅渲染 Discover 页面主体，无左侧 Rail。
3. **顶栏层级与分类胶囊条差异**：NSH 顶栏额外显示副标题「推荐作品、实时热榜与精选专题」与独立一行分类胶囊（`全部 / 插画・漫画 / 小说 / 为你推荐 / 排行榜 / 关注动态 / 最新作品`）；Flutter 顶栏仅保留「发现」主标题与右侧 5 个操作按钮。
4. **示例素材与排版换行差异**：NSH 使用 `assets/art_0..5.jpg` 占位插画，且 `#1` 卡片标题「【創作】合コンに行ったら女がいなかった話８３」末尾「３」孤立折行到第二行；Flutter 为真实 Pixiv 封面与单行标题。
5. **网格可见区与右缘裁切**：NSH 在 `1280×800` 视口下「热度标签」最右侧 `winter`、`最新投稿` 区域及底部「本月收藏 / PIXIVISION 特辑」模块受额外顶栏高度与窄视口影响整体下移且被截断更多；浅色卡片对比度及底部按钮（`详情 / 收藏`、`热榜 30+`）与 Flutter 深色基线结构不同。

## 5. 剩余阻塞与解阻步骤

1. 在具备 macOS GUI/WindowServer 的宿主终端（或 Zeron IPC 监听就绪后）从真实 `vendor/ptilo` 采集同尺寸浅色 Flutter 基线：
   - 桌面：`1920×1209` 浅色 `tab-discover`
   - 移动：`585×1209` 浅色 `tab-discover`
2. 在同一 GUI 宿主环境重跑组内已就绪的 R215 双端测试：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
   ```
   预期产出：
   - `nsh/r215_discover_desktop_dark_1920x1209.png` / `nsh/r215_discover_desktop_light_1920x1209.png`
   - `nsh/r215_discover_mobile_dark_585x1209.png` / `nsh/r215_discover_mobile_light_585x1209.png`
3. 成对原图齐全后，分别调用 `compare_parity.py` 生成桌面与移动浅色 4-Panel 并回填 MAE / Match(<=12)：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_desktop_light_1920x1209>" "nsh/r215_discover_desktop_light_1920x1209.png" "compare/discover_desktop_light_4panel.png" "Discover Desktop Light R215"
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_mobile_light_585x1209>" "nsh/r215_discover_mobile_light_585x1209.png" "compare/discover_mobile_light_4panel.png" "Discover Mobile Light R215"
   ```
