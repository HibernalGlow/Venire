# V29-R212I-HEL-PARITY-DISCOVER-LIGHT（Discover 浅色 4-Panel 对照核查回执）

- **时间**: 2026-12-30
- **分组目录**: `nsh/migration/screenshots/group_discover_shell_real/`
- **状态**: `BLOCKED`（缺真实浅色同尺寸 Flutter 基线，未产出 `compare/discover_light_4panel.png`，**不标为 `VERIFIED`**）
- **边界确认**: 仅新增本回执，未修改源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git add/commit/push`。

## 1. 基线盘点结论（`flutter_latest/ptilo/desktop/`）

经全量扫描 `nsh/migration/screenshots/flutter_latest/ptilo/desktop/`（共 84 张 PNG）：
- **全部 84 张桌面基线尺寸均为 `1920×1209`**（不存在 `1280×800`）。
- **浅色基线数量为 `0`**（`mean_rgb > 140` 命中 0 张，全部为深色主题）。
- Discover 相关桌面基线明细：

| 文件名 | 尺寸 | `mean_rgb` | 主题极性 |
| --- | --- | --- | --- |
| `tab-discover.png` | `1920×1209` | `101.4` | Dark |
| `discover-recommend.png` | `1920×1209` | `110.3` | Dark |
| `discover-following.png` | `1920×1209` | `110.4` | Dark |
| `discover-latest.png` | `1920×1209` | `95.7` | Dark |
| `discover-ranking.png` | `1920×1209` | `93.0` | Dark |
| `discover-edit.png` | `1920×1209` | `93.6` | Dark |

- 另核查 `flutter_latest/` 根目录 12 张 `*light*.png` 均为组件级或移动端裁片（`780×1654`、`780×1688`、`840×840`、`1200×360`、`1920×400`、`1920×440`、`720×1520`、`128×1600`、`440×1600`），无整页浅色 Discover 基线。
- 严格遵循「严禁跨尺寸混比 / 跨极性混比」约束，本轮未用深色 `1920×1209` 基线强行生成浅色 `discover_light_4panel.png`。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | Engine running (pid 695)，`IPC: not listening on 127.0.0.1:27654` |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellRealParity.test.tsx`（无网络权限） | `1` | `open("./DiscoverShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| 同上命令（开启 `RequiresNetworkAccess`） | `1` | 60s 超时：`the host did not connect in 60 s`；`nsh-macos-host` 报 `IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice`（沙箱无 GUI WindowServer/XPC） |
| `sips -g pixelWidth -g pixelHeight .../desktop/discover*.png .../tab-discover.png` | `0` | 确认 6 张 Discover 桌面基线均为 `1920×1209` |
| `uv run --no-project --with pillow python ...`（全量扫描亮度与尺寸） | `0` | 确认 `desktop/` 全量 `1920×1209` 且 0 张浅色基线 |

## 3. 现有截图资产与路径

- **现有 NSH 截图（均已在盘，未覆盖）**:
  - `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_dark.png`（`1280×800`, `mean_rgb=89.7`, `948672 bytes`, `2026-12-30 20:28:32`）
  - `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_light.png`（`1280×800`, `mean_rgb=193.8`, `929629 bytes`, `2026-12-30 20:28:33`）
- **现有四联图（仅深色）**:
  - `nsh/migration/screenshots/group_discover_shell_real/compare/discover_dark_4panel.png`（`6931207 bytes`, `2026-12-30 18:08:09`，以 `tab-discover.png` `1920×1209` 为画布生成，注意 NSH 原图为 `1280×800`）
- **浅色四联图**:
  - `nsh/migration/screenshots/group_discover_shell_real/compare/discover_light_4panel.png`：**未产出**（缺浅色同尺寸真实 Flutter 基线）
- **MAE / Match(<=12)**:
  - 浅色对照：**N/A（无有效同极性同尺寸基线）**

## 4. Top 5 视觉与结构差异（基于 `discover_shell_light.png` 与 `tab-discover.png` / `discover_dark_4panel.png` 目视核对）

1. **主题极性与基线尺寸不一致**：NSH `discover_shell_light.png` 为浅色 `1280×800`（`mean_rgb=193.8`），而 Flutter 桌面基线 `tab-discover.png` 仅存在深色 `1920×1209`（`mean_rgb=101.4`）。
2. **外层导航壳缺失**：Flutter `tab-discover.png` 左侧包含约 `64px` 垂直图标导航栏（含底部头像与设置入口），NSH `DiscoverShellRealParity.tsx` 仅渲染 Discover 页面主体内容区，无左侧 Rail。
3. **顶部标题与筛选条层级差异**：NSH 顶栏包含副标题「推荐作品、实时热榜与精选专题」以及单独一行分类胶囊（「全部 / 插画・漫画 / 小说 / 为你推荐 / 排行榜 / 关注动态 / 最新作品」），右侧 5 枚方形圆角图标按钮；Flutter 顶栏更紧凑，仅保留「发现」主标题与右侧操作按钮组，无副标题与该行胶囊条。
4. **卡片内容与占位素材差异**：Flutter 使用真实 Pixiv 插画/漫画封面及真实作者头像与文案；NSH 使用 `assets/art_0..5.jpg` 固定示例图与样本数据，且 `#1` 卡片标题「【創作】合コンに行ったら女がいなかった話８３」末尾「３」单独换行。
5. **网格比例与底部截断位置差异**：受视口尺寸（`1280×800` vs `1920×1209`）与新增顶部筛选条高度影响，NSH 下方「本月收藏」与「PIXIVISION 特辑」模块整体下移且纵向可见区域被裁切比例不同，同时「热度标签」右侧第 5 项 `winter` 在右缘截断。

## 5. 解阻所需剩余步骤

1. 在有 GUI/WindowServer 的终端或 Zeron IPC 环境以浅色主题、`1280×800`（或与 NSH 对齐的同尺寸，如同时将 `DiscoverShellRealParity.test.tsx` 与 Flutter 统一为 `1920×1209`）从真实 `vendor/ptilo` 采集 `tab-discover` 浅色 Flutter 基线 PNG。
2. 如需新鲜重采 `discover_shell_light.png`，在可连接 macOS WindowServer/XPC 的宿主环境重跑：
   `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellRealParity.test.tsx`
3. 使用同尺寸同极性两张原图运行：
   `uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py "<flutter_light>" "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_light.png" "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/compare/discover_light_4panel.png" "Discover Light Parity"`
4. 将实测 MAE / Match(<=12) 补录至新回执后，再评估是否可标 `VERIFIED`。
