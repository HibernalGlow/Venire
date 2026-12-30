# Handoff: `V29-R219B-HEL-PARITY-DISCOVER-SUITE` — Discover 明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-31`
- **Task**: `【V29-R219B-HEL-PARITY-DISCOVER-SUITE】Discover 明暗双主题桌面/移动 4-Panel 对照套件`
- **Group Dir**: `nsh/migration/screenshots/group_discover_shell_real/`
- **Status**: `BLOCKED`（**缺 4 组同尺寸同主题真实 NSH 原图及浅色桌面/移动 Flutter Discover 基线 Evidence，严禁标为 `VERIFIED`**）
- **Boundary**: 仅新增本回执；未修改源码、`vendor/`、`backlog/`、`.nsh/`、共享热点文件或已有截图；未执行 `git add/commit/push`。

## 1. 任务卡核对

- **`NSH-13`**（`backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`）
  - `title`: `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`
  - `status`: `In Progress` | `ordinal`: `13000` | `milestone`: `m-0` | `dependencies`: `[]` | `assignee`: `@group-d`
  - 注：`backlog/tasks/` 下另有一张同 ID 卡片 `nsh-13 - 迁移设置-以当前-freya-数据目录默认设置作为新迁移的全部默认设置.md`，本任务对应 Home/Discover 卡片。
- **承接交接**: `20261230-r216_hel-parity-discover-suite.md`（含 R217B/R217F/R217J/R217L 复测记录）。

## 2. 目录关联、Zeron CLI 与 NSH 版本核查

- **已关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（后两处仅供官方 CLI 使用，未翻阅或输出私密数据）。
- **命令与退出码**:
  1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`
     - `Data dir: /Users/glow/.zeron` | `Mode: synced` | `Engine: running (pid 695)` | `IPC: listening on 127.0.0.1:27654`
  2. `echo '{"command":"pwd && ls -la nsh/migration/screenshots/group_discover_shell_real/nsh","cwd":"/Users/glow/Base/Code/Freya/Venire"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code=1`
     - `stderr`: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
  3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code=0`
     - `stdout`: `nsh 0.11.1 (9b9260c)`

## 3. 真实 NSH 截图采集命令与退出码

- **命令**（`cwd`: `nsh/migration/screenshots/group_discover_shell_real`，`RequiresNetworkAccess: true`）：
  ```bash
  CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
  ```
- **退出码**: `1`（`error 2 tests: 0 passed, 2 failed (2m 0s)`）
- **失败日志**:
  - `DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light) (1m 0s)`
    - `open("./DiscoverShellR215Desktop.tsx"): the host did not connect in 60 s:`
    - `IORegisterForSystemPower failed`
    - `Error received in message reply handler: Connection invalid`
    - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
  - `DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 mobile 585x1209 (Dark & Light) (1m 0s)`
    - `open("./DiscoverShellR215Mobile.tsx"): the host did not connect in 60 s:`
    - `IORegisterForSystemPower failed`
    - `Error received in message reply handler: Connection invalid`
    - `Connection Invalid error for service com.apple.hiservices-xpcservice.`
- **`Str("tertiaryContainer")` 告警检查**: 实测 stderr 中**无** `Str("tertiaryContainer")` 类告警。
- **Shim token 核查**（`client:grep_search` `nsh/migration/screenshots/group_discover_shell_real/nsh-m3.shim.tsx`）：共 4 处定义（`DARK_COLORS` L33–34 `#1E4E4F` / `#BCEBEC`；`LIGHT_COLORS` L64–65 `#BCEBEC` / `#002021`）。

## 4. Flutter 基线与组内资产精确尺寸核验

- **核验命令**: `/opt/homebrew/bin/uv run --offline --no-project --with pillow python ...`（注：`/bin/sh` 默认 `PATH` 无 `uv`，需用 `/opt/homebrew/bin/uv`）→ `exit_code=0`

| 类别 | 文件路径 | 尺寸 | 模式 | `mean_rgb` | 主题极性 | 状态 |
| --- | --- | --- | --- | ---: | --- | --- |
| Flutter 桌面暗色 | `flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `101.4` (`R=102.0 G=102.4 B=99.8`) | Dark | 就绪 |
| Flutter 桌面暗色（参考） | `flutter_latest/ptilo/desktop/discover-recommend.png` | `1920×1209` | `RGBA` | `110.3` (`R=115.1 G=107.4 B=108.4`) | Dark | 就绪 |
| Flutter 移动暗色 | `flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `93.9` (`R=93.4 G=98.0 B=90.3`) | Dark | 就绪 |
| Flutter 移动暗色（参考） | `flutter_latest/ptilo/mobile/discover-recommend.png` | `585×1209` | `RGBA` | `95.9` (`R=97.3 G=97.3 B=93.1`) | Dark | 就绪 |
| Flutter 桌面浅色 | 缺失（`desktop/` 下 6 张 `*discover*` 均为 Dark） | 预期 `1920×1209` | — | — | Light | 缺失 |
| Flutter 移动浅色 | 缺失（`mobile/` 下 6 张 `*discover*` 均为 Dark） | 预期 `585×1209` | — | — | Light | 缺失 |
| 组内旧 NSH 暗色 | `group_discover_shell_real/nsh/discover_shell_dark.png` | `1280×800` | `RGBA` | `89.7` (`R=89.6 G=93.7 B=85.9`) | Dark | 旧尺寸，不可混比 |
| 组内旧 NSH 浅色 | `group_discover_shell_real/nsh/discover_shell_light.png` | `1280×800` | `RGBA` | `193.8` (`R=194.5 G=198.6 B=188.3`) | Light | 旧尺寸，不可混比 |
| 组内旧四联图 | `group_discover_shell_real/compare/discover_dark_4panel.png` | `7740×1265` | `RGB` | `96.1` (`R=114.0 G=79.9 B=94.5`) | Dark | 前轮产物 |

## 5. 四组对照套件矩阵汇总

| 组别 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 1. 浅色桌面 (`1920×1209`) | 缺失 | 未产出（预期 `nsh/r215_discover_desktop_light_1920x1209.png`） | 未生成（严禁跨主题/跨尺寸混比） | N/A | N/A | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | 缺失 | 未产出（预期 `nsh/r215_discover_mobile_light_585x1209.png`） | 未生成（严禁跨主题/跨尺寸混比） | N/A | N/A | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-discover.png` (`1920×1209`) | 未产出（预期 `nsh/r215_discover_desktop_dark_1920x1209.png`） | 未生成（严禁跨尺寸混比） | N/A | N/A | `BLOCKED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-discover.png` (`585×1209`) | 未产出（预期 `nsh/r215_discover_mobile_dark_585x1209.png`） | 未生成（严禁跨尺寸混比） | N/A | N/A | `BLOCKED` |

## 6. Top 5 差异说明

因当前沙盒受 XPC/WindowServer 限制未产出 `1920×1209` 与 `585×1209` 四组真实 NSH 原图，且缺少浅色 Flutter Discover 双端基线，本轮未运行 `compare_parity.py`，无法产生新的像素级 Top 5 差异数据。历史目视结构差异延续 `20261230-r216_hel-parity-discover-suite.md` 第 4 节（视口尺寸断点差异、外层 60px 窄轨侧栏缺失、顶栏层级差异、排行 `#1` 卡片结构差异、占位素材与窄视口右缘裁切）。

## 7. 阻塞原因与后续解阻步骤

1. **阻塞原因**:
   - 当前会话无 `zeron mcp` 工具，且 `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` 因缺少 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 报错退出（`exit_code=1`）。
   - 沙盒 `client:run_command` 虽已使用指定的 `CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target'`，但 `nsh-macos-host` 无法连接 macOS GUI WindowServer/XPC（`com.apple.hiservices-xpcservice` Connection invalid），两个测试均在 60s 后超时退出（`exit_code=1`）。
   - `flutter_latest/ptilo/{desktop,mobile}/` 缺失浅色 Discover 真实 Flutter 基线。
2. **解阻步骤（需在具备 macOS GUI WindowServer 的宿主机终端或 Zeron Agent 会话执行）**:
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
   ```
   产出 4 张原图后，先从真实 `vendor/ptilo` 补采浅色桌面 `1920×1209` 与浅色移动 `585×1209` Discover 基线，再使用 `/opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"` 生成四组同尺寸同主题四联图并回填 MAE、`Match(<=12)` 与 Top 5 差异。
