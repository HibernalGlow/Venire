# V29-R216-HEL-PARITY-DISCOVER-SUITE（Discover 明暗双主题桌面/移动 4-Panel 对照套件回执）

- **时间**: 2026-12-30
- **对应任务卡**: `NSH-13` — `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`（`ordinal: 13000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`）
- **分组目录**: `nsh/migration/screenshots/group_discover_shell_real/`
- **状态**: `BLOCKED`（**缺同尺寸同主题真实 NSH 四组原图及浅色 Flutter 基线 Evidence，严禁标为 `VERIFIED`**）
- **边界确认**: 仅新增本回执，未修改源码、`vendor/`、`.nsh/`、共享热点文件或已有截图；未执行 `git add/commit/push`。

## 1. 基线与组内资产精确尺寸核实

### Flutter 真实基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）

| 组别 | 基线文件名 | 尺寸 | 模式 | `mean_rgb` | 主题极性 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 桌面暗色 | `flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `101.4` (R=102.0 G=102.4 B=99.8) | Dark | 就绪 |
| 移动暗色 | `flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `93.9` (R=93.4 G=98.0 B=90.3) | Dark | 就绪 |
| 桌面浅色 | 缺失（`flutter_latest/ptilo/desktop/` 下 84 张均无浅色 Discover） | 预期 `1920×1209` | - | - | Light | 缺失 |
| 移动浅色 | 缺失（`flutter_latest/ptilo/mobile/` 下 73 张均无浅色 Discover） | 预期 `585×1209` | - | - | Light | 缺失 |

附注：`discover-recommend.png`（桌面 `1920×1209` `mean_rgb=110.3`，移动 `585×1209` `mean_rgb=95.9`）同属 Dark。严禁跨尺寸或跨主题混比。

### 组内现有产物（`nsh/migration/screenshots/group_discover_shell_real/`）

| 相对路径 | 尺寸 | 模式 | `mean_rgb` | 主题极性 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nsh/discover_shell_dark.png` | `1280×800` | `RGBA` | `89.7` (R=89.6 G=93.7 B=85.9) | Dark | 旧 `DiscoverShellRealParity.test.tsx` 产物（非 `1920×1209`/`585×1209`） |
| `nsh/discover_shell_light.png` | `1280×800` | `RGBA` | `193.8` (R=194.5 G=198.6 B=188.3) | Light | 旧 `DiscoverShellRealParity.test.tsx` 产物（非 `1920×1209`/`585×1209`） |
| `compare/discover_dark_4panel.png` | `7740×1265` | `RGB` | `96.1` (R=114.0 G=79.9 B=94.5) | Dark | 前轮产物 |

- **`Str("tertiaryContainer")` 告警排查**：`nsh-m3.shim.tsx` 已在 `DARK_COLORS`（`#1E4E4F` / `#BCEBEC`）与 `LIGHT_COLORS`（`#BCEBEC` / `#002021`）完整定义 `tertiaryContainer` 与 `onTertiaryContainer`，实测 `nsh test` probe 输出未出现 `Str("tertiaryContainer")` 类告警。

## 2. 命令与退出码

| 命令 | 退出码 | 结果摘要 |
| --- | --- | --- |
| `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654` |
| `uv run --no-project --with pillow python ...`（基线尺寸/亮度核验） | `0` | 完成全部 7 张基线/组内 PNG 精确尺寸、模式与 `mean_rgb` 核验 |
| `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx`（无网络权限） | `1` | `open("./DiscoverShellR215Desktop.tsx"): cannot start a dev server: Operation not permitted (os error 1)` |
| `timeout 15 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx 2>&1 \| head -n 40`（`RequiresNetworkAccess: true`） | `0`（管道退出） | `nsh-macos-host[87952]` 在 14.7s 处收到 `SIGTERM` 尚未连上：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.`、`Error received in message reply handler: Connection invalid`（沙箱无 macOS GUI WindowServer/XPC） |
| `ls -la /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh && ls -ld /Volumes/BOX/rossi-target 2>&1` | `1` | `nsh` 二进制就绪（`87,965,952 bytes`）；`/Volumes/BOX/rossi-target: Operation not permitted` |
| `timeout 90 env ... nsh test ... DiscoverShellR215.test.tsx`（后台长跑） | 超时未返回 | `nsh/discover_shell_{dark,light}.png` 时间戳未更新，无新增 `r215_discover_*` PNG |
| `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...`（4 组） | 未执行 | 缺同尺寸 NSH 四组原图与浅色 Flutter 双端基线，严禁跨尺寸/跨主题混比 |

## 3. 原图、四联图路径与指标

| 套件 | Flutter 基线 | NSH 原图 | 四联图 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- |
| 浅色桌面 (`1920×1209`) | 缺失 | 缺失（预期 `nsh/r215_discover_desktop_light_1920x1209.png`） | 未产出 | N/A | N/A |
| 浅色移动 (`585×1209`) | 缺失 | 缺失（预期 `nsh/r215_discover_mobile_light_585x1209.png`） | 未产出 | N/A | N/A |
| 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-discover.png` (`1920×1209`) | 缺失（预期 `nsh/r215_discover_desktop_dark_1920x1209.png`） | 未产出 | N/A | N/A |
| 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-discover.png` (`585×1209`) | 缺失（预期 `nsh/r215_discover_mobile_dark_585x1209.png`） | 未产出 | N/A | N/A |

## 4. Top 5 差异说明（延续 R215I/R215K 核实，待同尺寸原图产出后做像素级复核）

因本轮未产出 `1920×1209` / `585×1209` NSH 四组原图，无法计算像素级 Top 5 差异。基于组内既有 `1280×800` NSH 图与 `flutter_latest/ptilo/{desktop,mobile}/tab-discover.png` 目视结构差异：

1. **视口尺寸与布局断点不一致**：现有 NSH 图为 `1280×800`，缺少桌面 `1920×1209` 全幅网格与移动端 `585×1209` 单列流 + 底部悬浮 `VenireFloatingDock`。
2. **外层导航壳缺失**：桌面基线含左侧约 `60–64px` 窄轨图标栏（头像、快捷设置、侧栏切换）；现有 `group_discover_shell_real` 仅渲染页面主体。
3. **顶栏层级差异**：NSH 现有图额外包含副标题与独立分类胶囊行；Flutter 基线桌面顶栏为单行「发现」+ 右侧 5 个操作按钮，移动端为双行结构。
4. **排行 `#1` 卡片与标题折行**：NSH 现有图 `#1` 标题末尾字符易孤立折行且采用上图下文 + `详情/收藏` 按钮，Flutter 为满幅封面叠加星形徽章与底部白字单行省略标题/作者。
5. **素材占位与右缘裁切**：NSH 使用 `assets/art_0..5.jpg` 占位插画，Flutter 为真实 Pixiv 封面；窄视口下热度标签最右侧与底部模块被裁切。

## 5. 剩余阻塞与解阻步骤

1. 在具备 macOS GUI WindowServer 且可访问 `/Volumes/BOX/rossi-target` 的宿主机终端（或启动 Zeron IPC 后）运行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
   ```
   确认终端无 `Str("tertiaryContainer")` 类告警，并校验产出 4 张原图精确尺寸：
   - `nsh/r215_discover_desktop_dark_1920x1209.png` (`1920×1209`)
   - `nsh/r215_discover_desktop_light_1920x1209.png` (`1920×1209`)
   - `nsh/r215_discover_mobile_dark_585x1209.png` (`585×1209`)
   - `nsh/r215_discover_mobile_light_585x1209.png` (`585×1209`)
2. 从真实 `vendor/ptilo` 补采浅色桌面（`1920×1209`）与浅色移动（`585×1209`）Flutter Discover 基线。
3. 依次对 4 组同尺寸同主题原图执行 `compare_parity.py` 并回填 MAE、Match(<=12) 与像素级 Top 5 差异：
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png" \
     "nsh/r215_discover_desktop_dark_1920x1209.png" \
     "compare/r216_discover_desktop_dark_4panel.png" \
     "Discover Desktop Dark R216 (1920x1209)"

   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png" \
     "nsh/r215_discover_mobile_dark_585x1209.png" \
     "compare/r216_discover_mobile_dark_4panel.png" \
     "Discover Mobile Dark R216 (585x1209)"
   ```
   （浅色两组待浅色 Flutter 基线补齐后以同样参数执行。）

## 6. R217B 复测补充回执（2026-12-30）

- **本轮任务 ID**: `V29-R217B-HEL-PARITY-DISCOVER-SUITE`
- **边界确认**: 仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`，未修改任何源码、`vendor/`、`backlog/` 或现有截图，未执行 `git commit`。
- **目录与工具状态**: 已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **本轮实测命令与退出码**:
  1. `timeout 60 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx 2>&1`（`Cwd`: `nsh/migration/screenshots/group_discover_shell_real`, `RequiresNetworkAccess: true`）→ 退出码 `124`。
     - 输出：
       - `✗ DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light) (59.8s)`
       - `open("./DiscoverShellR215Desktop.tsx"): the host exited with signal: 15 (SIGTERM) before it connected:`
       - `IORegisterForSystemPower failed`
       - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
       - `Error received in message reply handler: Connection invalid`
     - 未出现 `Str("tertiaryContainer")` 类告警。
  2. `uv run --no-project --with pillow python` 核验基线与现有 NSH 截图尺寸/亮度 → 退出码 `0`：
     - `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209` | `RGBA` | `mean_rgb=101.4 (R=102.0, G=102.4, B=99.8)`
     - `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209` | `RGBA` | `mean_rgb=93.9 (R=93.4, G=98.0, B=90.3)`
     - `group_discover_shell_real/nsh/discover_shell_dark.png`: `1280x800` | `RGBA` | `mean_rgb=89.7 (R=89.6, G=93.7, B=85.9)`
     - `group_discover_shell_real/nsh/discover_shell_light.png`: `1280x800` | `RGBA` | `mean_rgb=193.8 (R=194.5, G=198.6, B=188.3)`
     - `group_discover_shell_real/compare/discover_dark_4panel.png`: `7740x1265` | `RGB` | `mean_rgb=96.1 (R=114.0, G=79.9, B=94.5)`
  3. `ls -la /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/*discover*` → 退出码 `0`（确认无浅色 Discover 基线）。
  4. `nsh-m3.shim.tsx` 检索 `tertiaryContainer` → 共 4 处定义（`DARK_COLORS` `#1E4E4F` / `#BCEBEC`、`LIGHT_COLORS` `#BCEBEC` / `#002021`）。
- **结论**: 保持 `BLOCKED`（缺 macOS GUI WindowServer/XPC 会话以产出 4 张同尺寸真实 NSH 截图，且缺浅色桌面/移动 Flutter `ptiloSage` 真实基线）。严禁将旧 `1280×800` 截图与 `1920×1209`/`585×1209` 基线混比，亦严禁标为 `VERIFIED`。

## 7. R217F 复测补充回执（2026-12-30）

- **本轮任务 ID**: `V29-R217F-HEL-PARITY-DISCOVER-SUITE`
- **任务卡核对**: `NSH-13` — `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`（`ordinal: 13000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`）
  - 注：`backlog/tasks/` 下存在两张同为 `id: NSH-13` 的卡片（另一张为 `迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`，`milestone: m-1`, `assignee: @coordinator`），本任务对应 Home/Discover 卡片。
- **边界确认**: 仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`，未修改任何源码、`vendor/`、`backlog/` 或已有截图；未执行 `git add/commit/push`。
- **目录与 Zeron CLI 状态**: 已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处未翻阅或输出私密数据）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **本轮实测命令与退出码**:
  1. `timeout 30 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx 2>&1`（`Cwd`: `nsh/migration/screenshots/group_discover_shell_real`, `RequiresNetworkAccess: true`）→ 退出码 `124`。
     - 输出：
       - `✗ DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light) (29.6s)`
       - `open("./DiscoverShellR215Desktop.tsx"): the host exited with signal: 15 (SIGTERM) before it connected:`
       - `2026-12-30 23:56:36.291 nsh-macos-host[48689:22171500] IORegisterForSystemPower failed`
       - `2026-12-30 23:56:36.439 nsh-macos-host[48689:22171653] Connection Invalid error for service com.apple.hiservices-xpcservice.`
       - `2026-12-30 23:56:36.439 nsh-macos-host[48689:22171500] Error received in message reply handler: Connection invalid`
     - **告警检查**：输出中无 `Str("tertiaryContainer")` 类告警。
  2. `grep -n "tertiaryContainer" nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx` → 退出码 `0`（第 33 行 `DARK_COLORS`: `#1E4E4F`，第 64 行 `LIGHT_COLORS`: `#BCEBEC`）。
  3. `ls -la nsh/migration/screenshots/flutter_latest/ptilo/desktop/*discover* nsh/migration/screenshots/flutter_latest/ptilo/mobile/*discover*` → 退出码 `0`（桌面/移动各 6 张，均为暗色基线，无浅色 Discover 基线）。
  4. `uv run --no-project --with pillow python` 核验基线与现有 NSH 截图 → 退出码 `0`：
     - `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209` | `RGBA` | `mean_rgb=101.4 (R=102.0, G=102.4, B=99.8)`
     - `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209` | `RGBA` | `mean_rgb=93.9 (R=93.4, G=98.0, B=90.3)`
     - `group_discover_shell_real/nsh/discover_shell_dark.png`: `1280x800` | `RGBA` | `mean_rgb=89.7 (R=89.6, G=93.7, B=85.9)`
     - `group_discover_shell_real/nsh/discover_shell_light.png`: `1280x800` | `RGBA` | `mean_rgb=193.8 (R=194.5, G=198.6, B=188.3)`
     - `group_discover_shell_real/compare/discover_dark_4panel.png`: `7740x1265` | `RGB` | `mean_rgb=96.1 (R=114.0, G=79.9, B=94.5)`
  5. `compare_parity.py` 四组对比 → **未执行**（缺同尺寸 4 张 NSH 原图及浅色桌面/移动 Flutter 基线，严禁跨尺寸/跨主题混比）。
- **结论**: 保持 `BLOCKED`（缺 macOS GUI WindowServer/XPC 会话以产出 `1920×1209` / `585×1209` 四组真实 NSH 截图，且缺浅色桌面/移动 Flutter `ptiloSage` 真实基线）。缺证据不得标为 `VERIFIED`。

## 8. R217J 复测补充回执（2026-12-30）

- **本轮任务 ID**: `V29-R217J-HEL-PARITY-DISCOVER-SUITE`
- **任务卡核对**: `NSH-13` — `nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`（`ordinal: 13000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`）
  - 备注：`backlog/tasks/` 下仍存在两张 `NSH-13` 卡片（另一张为 `nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`），本任务对应 Home/Discover 卡片。
- **边界确认**: 仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`，未修改源码、`vendor/`、`backlog/` 或已有截图；未执行 `git add/commit/push`。
- **目录与 Zeron CLI 状态**: 已关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处未翻阅或输出私密数据）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **本轮实测命令与退出码**:
  1. `ls -ld /Volumes/BOX/rossi-target 2>&1` → `Operation not permitted`（当前沙箱无法访问外部构建目录）。
  2. `timeout 30 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx 2>&1`（`Cwd`: `nsh/migration/screenshots/group_discover_shell_real`, `RequiresNetworkAccess: true`）→ 退出码 `124`（超时；`nsh/` 目录未新增 `r215_discover_*` PNG）。
  3. `timeout 20 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx > /tmp/nsh_r217j.log 2>&1; ec=$?; echo "EXIT_CODE=$ec"; cat /tmp/nsh_r217j.log` → `EXIT_CODE=124`，日志为空（在 20s 窗口内挂起等待 macOS GUI WindowServer/XPC 连接，无 `Str("tertiaryContainer")` 类告警）。
  4. `grep -n "tertiaryContainer" nsh-m3.shim.tsx` → 退出码 `0`（第 33 行 `DARK_COLORS`: `#1E4E4F`；第 64 行 `LIGHT_COLORS`: `#BCEBEC`）。
  5. `ls -la .../flutter_latest/ptilo/desktop/*discover* .../flutter_latest/ptilo/mobile/*discover*` → 退出码 `0`（桌面/移动各 6 张，均无浅色 Discover 基线）。
  6. `uv run --no-project --with pillow python` 核验基线与现有 NSH 截图尺寸/亮度 → 退出码 `0`：
     - `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209 | RGBA | mean_rgb=101.4 (R=102.0, G=102.4, B=99.8)`（Dark）
     - `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209 | RGBA | mean_rgb=93.9 (R=93.4, G=98.0, B=90.3)`（Dark）
     - `group_discover_shell_real/nsh/discover_shell_dark.png`: `1280x800 | RGBA | mean_rgb=89.7 (R=89.6, G=93.7, B=85.9)`（Dark）
     - `group_discover_shell_real/nsh/discover_shell_light.png`: `1280x800 | RGBA | mean_rgb=193.8 (R=194.5, G=198.6, B=188.3)`（Light）
     - `group_discover_shell_real/compare/discover_dark_4panel.png`: `7740x1265 | RGB | mean_rgb=96.1 (R=114.0, G=79.9, B=94.5)`（Dark）
  7. `compare_parity.py` 四组对比 → **未执行**（缺 4 张同尺寸真实 NSH 原图及浅色桌面/移动 Flutter 基线，严禁跨尺寸/跨主题混比）。
- **结论**: 保持 `BLOCKED`（缺 macOS GUI WindowServer/XPC 会话、`/Volumes/BOX/rossi-target` 访问权限及浅色桌面/移动 Flutter 基线）。缺证据不得标为 `VERIFIED`。


## 9. R217L 复测补充回执（2026-12-30）

- **本轮任务 ID**: `V29-R217L-HEL-PARITY-DISCOVER-SUITE`
- **任务卡核对**: `NSH-13` — `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`（`ordinal: 13000`, `milestone: m-0`, `dependencies: []`, `status: In Progress`）
  - 备注：`backlog/tasks/` 下仍存在两张同为 `NSH-13` 的卡片（另一张为 `nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`），本任务对应 Home/Discover 卡片。
- **边界确认**: 仅追加本节至 `nsh/migration/handoffs/20261230-r216_hel-parity-discover-suite.md`，未修改任何源码、`vendor/`、`backlog/` 或已有截图；未执行 `git add/commit/push`。
- **目录与 Zeron CLI 状态**: 已通过 `client:connect_folders` 确认并关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处未翻阅或输出私密数据）。
  - `/Users/glow/.local/zeron-cli/zeron status` → 退出码 `0`（`Mode: synced`, `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`）。
- **本轮实测命令与退出码**:
  1. `uv run --no-project --with pillow python` 核验基线与现有 NSH 截图精确尺寸与亮度 → 退出码 `0`：
     - `flutter_latest/ptilo/desktop/tab-discover.png`: `1920x1209 | RGBA | mean_rgb=101.4 (R=102.0, G=102.4, B=99.8)`（Dark）
     - `flutter_latest/ptilo/desktop/discover-recommend.png`: `1920x1209 | RGBA | mean_rgb=110.3 (R=115.1, G=107.4, B=108.4)`（Dark）
     - `flutter_latest/ptilo/mobile/tab-discover.png`: `585x1209 | RGBA | mean_rgb=93.9 (R=93.4, G=98.0, B=90.3)`（Dark）
     - `flutter_latest/ptilo/mobile/discover-recommend.png`: `585x1209 | RGBA | mean_rgb=95.9 (R=97.3, G=97.3, B=93.1)`（Dark）
     - `group_discover_shell_real/nsh/discover_shell_dark.png`: `1280x800 | RGBA | mean_rgb=89.7 (R=89.6, G=93.7, B=85.9)`（Dark）
     - `group_discover_shell_real/nsh/discover_shell_light.png`: `1280x800 | RGBA | mean_rgb=193.8 (R=194.5, G=198.6, B=188.3)`（Light）
     - `group_discover_shell_real/compare/discover_dark_4panel.png`: `7740x1265 | RGB | mean_rgb=96.1 (R=114.0, G=79.9, B=94.5)`（Dark）
  2. `grep -n "tertiaryContainer" nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx` → 退出码 `0`（第 33 行 `DARK_COLORS`: `#1E4E4F`；第 64 行 `LIGHT_COLORS`: `#BCEBEC`）。
  3. `ls -la .../flutter_latest/ptilo/desktop/*discover* .../flutter_latest/ptilo/mobile/*discover*` → 退出码 `0`（桌面/移动各 6 张，均无浅色 Discover 基线）。
  4. `ls -ld /Volumes/BOX/rossi-target 2>&1` → `Operation not permitted`（沙箱无外部构建目录访问权限）。
  5. `timeout 30 env CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx 2>&1`（`Cwd`: `nsh/migration/screenshots/group_discover_shell_real`, `RequiresNetworkAccess: true`）→ 退出码 `124`（超时，未输出 `Str("tertiaryContainer")` 类告警，`nsh/` 目录仍仅保留旧的 `discover_shell_{dark,light}.png`）。
  6. `compare_parity.py` 四组对比 → **未执行**（缺 4 张同尺寸真实 NSH 原图及浅色桌面/移动 Flutter 基线，严禁跨尺寸/跨主题混比）。
- **结论**: 保持 `BLOCKED`（缺 macOS GUI WindowServer/XPC 会话、`/Volumes/BOX/rossi-target` 访问权限及浅色桌面/移动 Flutter 基线）。缺证据不得标为 `VERIFIED`。
