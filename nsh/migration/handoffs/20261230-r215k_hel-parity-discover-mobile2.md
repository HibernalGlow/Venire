# V29-R215K-HEL-PARITY-DISCOVER-MOBILE2（Discover 移动端二轮真实截图与 4-Panel 对照回执）

- **时间**: 2026-12-30
- **对应任务卡**: `NSH-13` — `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`（`ordinal: 13000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`）
- **分组目录**: `nsh/migration/screenshots/group_discover_shell_real/`
- **状态**: `BLOCKED`（**缺同尺寸真实 NSH 移动端/桌面端原图 Evidence，严禁标为 `VERIFIED`**）
- **边界确认**: 仅新增本回执，未修改源码、`vendor/`、`.nsh/`、共享热点文件或已有截图；未执行 `git add/commit/push`。

## 1. 基线与组内资产精确尺寸核实

### 组内现有 PNG（`nsh/migration/screenshots/group_discover_shell_real/`）

| 相对路径 | 尺寸 | 模式 | `mean_rgb` | 主题极性 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nsh/discover_shell_dark.png` | `1280×800` | `RGBA` | `89.7` (R=89.6 G=93.7 B=85.9) | Dark | `DiscoverShellRealParity.test.tsx` 既有产物 |
| `nsh/discover_shell_light.png` | `1280×800` | `RGBA` | `193.8` (R=194.5 G=198.6 B=188.3) | Light | `DiscoverShellRealParity.test.tsx` 既有产物 |
| `compare/discover_dark_4panel.png` | `7740×1265` | `RGB` | `96.1` (R=114.0 G=79.9 B=94.5) | Dark | 前轮产物（4×`1920×1209` 横排画布） |

### Flutter 真实基线核实（`nsh/migration/screenshots/flutter_latest/ptilo/`）

| 平台 | 基线文件名 | 尺寸 | 模式 | `mean_rgb` | 主题极性 |
| --- | --- | --- | --- | --- | --- |
| 桌面 | `flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `101.4` (R=102.0 G=102.4 B=99.8) | Dark |
| 移动 | `flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `93.9` (R=93.4 G=98.0 B=90.3) | Dark |

- **关键缺口**：组内 `nsh/` 下目前**无 `1920×1209` 桌面原图，也无 `585×1209` 移动原图**。遵循「固定记录 Flutter 基线文件名与尺寸，严禁跨尺寸混比 / 勿跨组混比」约束，未将既有 `1280×800` NSH 图与 `1920×1209` / `585×1209` Flutter 基线强行拼合计算 4-Panel。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`，`Mode: synced`，`IPC: not listening on 127.0.0.1:27654` |
| `/Users/glow/.local/zeron-cli/zeron --help` | `0` | 确认 `zeron mcp` / `zeron tool` 依赖运行中 IPC；当前 IPC 未监听 |
| `ls -la /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh /Volumes/BOX/rossi-target` | `0`（stderr 含权限报错） | `nsh` 二进制存在（87,965,952 bytes，Dec 26 15:42）；`/Volumes/BOX/rossi-target: Operation not permitted` |
| `uv run --no-project --with pillow python -c "...Image size & ImageStat..."` | `0` | 完成全部 5 张基线/组内 PNG 精确尺寸、模式与亮度均值核验 |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx`（75s 超时保护，`RequiresNetworkAccess: true`） | `124` | `open("./DiscoverShellR215Desktop.tsx"): the host did not connect in 60 s`；stderr：`nsh-macos-host[62924]: IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`、`Error received in message reply handler: Connection invalid`（沙箱无 macOS GUI WindowServer/XPC） |
| `compare_parity.py` 桌面/移动 4-Panel | 未执行 | 缺 `nsh/r215_discover_desktop_dark_1920x1209.png` 与 `nsh/r215_discover_mobile_dark_585x1209.png`，严禁跨尺寸混比 |

## 3. 原图、四联图路径与指标

- **Flutter 桌面基线**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png`（`1920×1209`，Dark）
- **Flutter 移动基线**: `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209`，Dark）
- **NSH 桌面原图**: 缺失（预期路径 `nsh/migration/screenshots/group_discover_shell_real/nsh/r215_discover_desktop_dark_1920x1209.png`）
- **NSH 移动原图**: 缺失（预期路径 `nsh/migration/screenshots/group_discover_shell_real/nsh/r215_discover_mobile_dark_585x1209.png`）
- **4-Panel 输出**: 未产出（桌面/移动均阻塞）
- **MAE / Match(<=12)**: `N/A`（无同尺寸成对原图）

## 4. Top 5 视觉与结构差异（目视对照，非跨尺寸像素比）

对照 `flutter_latest/ptilo/mobile/tab-discover.png`（`585×1209` Dark）与组内现有 `nsh/discover_shell_dark.png`（`1280×800` Dark）目视记录，待 GUI 宿主机产出同尺寸 `585×1209` 后再做像素级 Top 5 复核：

1. **视口形态与布局断点不同**：`discover_shell_dark.png` 为 `1280×800` 桌面双列 Bento，不含移动端纵向单列流与底部悬浮 `VenireFloatingDock`（`推荐 / 发现 / 动态 / 我的`）。
2. **移动端顶栏双行结构缺失**：Flutter 移动基线首行为「发现」+ 头像 + 下载角标(`99+`) + 设置，次行为右对齐 Connected Button Group（编辑 / 搜索 / 刷新 / 更多）；现有 NSH 图为桌面单行顶栏且额外包含副标题与分类胶囊行。
3. **排行 `#1` 卡片信息布局与标题折行**：Flutter 移动基线 `#1` 为满幅封面 + 左上星形徽章与「当前最热」胶囊 + 底部白字单行省略标题/作者；NSH 现有图为上方插画 + 下方文字区 + `详情 / 收藏` 按钮，且标题末尾「３」孤立折行。
4. **热度标签与最新投稿区密度差异**：Flutter 移动端热度标签展示 3 列方形圆角图（无右缘截断），最新投稿区左侧 `30` 下方紧凑展示 2 张横滑卡片；NSH 现有桌面图展示 4.5 列标签且最右侧 `winter` 被截断。
5. **素材占位与主题微差**：NSH 组内 `assets/art_0..5.jpg` 为统一风格占位插画，Flutter 实机图为真实 Pixiv 封面，后续做同尺寸 Pixel Parity 时需明确区分真实布局对齐与素材差异。

## 5. 剩余阻塞与解阻步骤

1. 在具备 macOS GUI WindowServer 且可访问 `/Volumes/BOX/rossi-target` 的宿主终端（或开启 Zeron IPC 后）运行组内已就绪的 `DiscoverShellR215.test.tsx`：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
   ```
   预期产出：
   - `nsh/r215_discover_desktop_dark_1920x1209.png` / `nsh/r215_discover_desktop_light_1920x1209.png`
   - `nsh/r215_discover_mobile_dark_585x1209.png` / `nsh/r215_discover_mobile_light_585x1209.png`
2. 确认原图尺寸与 Flutter 基线完全一致（桌面 `1920×1209`、移动 `585×1209`）后，依次生成 4-Panel 并回填 MAE / Match(<=12)：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/nsh/r215_discover_desktop_dark_1920x1209.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/compare/r215k_discover_desktop_dark_4panel.png" \
     "Discover Desktop Dark R215K (1920x1209)"

   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/nsh/r215_discover_mobile_dark_585x1209.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real/compare/r215k_discover_mobile_dark_4panel.png" \
     "Discover Mobile Dark R215K (585x1209)"
   ```
