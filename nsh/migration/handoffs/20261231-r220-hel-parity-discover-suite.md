# Handoff: `V29-R220-HEL-PARITY-DISCOVER-SUITE` — Discover 明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-31`
- **Task**: `【V29-R220-HEL-PARITY-DISCOVER-SUITE】Discover 明暗双主题桌面/移动 4-Panel 对照套件`
- **Group Dir**: `nsh/migration/screenshots/group_discover_shell_real/`
- **Status**: `BLOCKED`（缺 4 组同尺寸同主题真实 NSH 原图及浅色桌面/移动 Flutter Discover 基线 Evidence，**不得标为 `VERIFIED`**）
- **Boundary**: 仅新增本回执；未修改任何源码、`vendor/`、`backlog/`、`.nsh/`、共享热点文件或已有截图；未执行 `git add/commit/push`。

## 1. 任务卡与交接核对

- **`NSH-13`**（`backlog/tasks/nsh-13 - Home-Discover-发现页-Bento-小组件看板-编辑模式与统一窄轨侧栏复刻.md`）
  - `title`: `[Home / Discover] 发现页 Bento 小组件看板、编辑模式与统一窄轨侧栏复刻（对齐最新实机图）`
  - `status`: `In Progress` | `ordinal`: `13000` | `milestone`: `m-0` | `dependencies`: `[]` | `assignee`: `@group-d`
- **承接交接**: `20261231-r219b-hel-parity-discover-suite.md`、`20261230-r216_hel-parity-discover-suite.md`

## 2. 目录关联、Zeron CLI 与 NSH 版本实测

- **目录关联**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（本轮均已通过 `client:connect_folders` 获准 `NEWLY_CONNECTED`；后两处仅供官方 CLI 使用，未翻阅或输出私密数据）。
- **命令与退出码**:
  1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`
     - `Data dir: /Users/glow/.zeron` | `Mode: synced` | `Engine: running (pid 695)` | `IPC: listening on 127.0.0.1:27654`
  2. `echo '{"command":"pwd && ls -la nsh/migration/screenshots/group_discover_shell_real/nsh","cwd":"/Users/glow/Base/Code/Freya/Venire"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` → `exit_code=1`
     - `stderr`: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
  3. `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` → `exit_code=0`
     - `stdout`: `nsh 0.11.1 (9b9260c)`

## 3. 真实 NSH 截图采集命令与退出码

- **命令**（`cwd`: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real`，`RequiresNetworkAccess: true`）：
  ```bash
  /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version && \
    CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
    /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
  ```
- **退出码**: `1`（`error 2 tests: 0 passed, 2 failed (2m 0s)`）
- **失败日志**:
  - `DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 desktop 1920x1209 (Dark & Light) (1m 0s)`
    - `open("./DiscoverShellR215Desktop.tsx"): the host did not connect in 60 s:`
    - `2026-12-31 02:11:51.320 nsh-macos-host[10327:24118710] IORegisterForSystemPower failed`
    - `2026-12-31 02:11:51.374 nsh-macos-host[10327:24118715] Connection Invalid error for service com.apple.hiservices-xpcservice.`
    - `2026-12-31 02:11:51.374 nsh-macos-host[10327:24118710] Error received in message reply handler: Connection invalid`
  - `DiscoverShellR215.test.tsx › PtiloDiscoverPage R215 mobile 585x1209 (Dark & Light) (1m 0s)`
    - `open("./DiscoverShellR215Mobile.tsx"): the host did not connect in 60 s:`
    - `2026-12-31 02:12:51.344 nsh-macos-host[12790:24136684] IORegisterForSystemPower failed`
    - `2026-12-31 02:12:51.376 nsh-macos-host[12790:24136684] Error received in message reply handler: Connection invalid`
    - `2026-12-31 02:12:51.376 nsh-macos-host[12790:24136688] Connection Invalid error for service com.apple.hiservices-xpcservice.`
- **Shim `tertiaryContainer` 核查**（`nsh-m3.shim.tsx`）：共 4 处定义（L33 `#1E4E4F`、L34 `#BCEBEC`、L64 `#BCEBEC`、L65 `#002021`）。

## 4. Flutter 基线与组内资产精确尺寸核验

- **命令**: `/opt/homebrew/bin/uv run --offline --no-project --with pillow python - << 'EOF' ... EOF` → `exit_code=0`

| 类别 | 文件路径 | 尺寸 | 模式 | `mean_rgb` | 主题极性 | 状态 |
| --- | --- | --- | --- | ---: | --- | --- |
| Flutter 桌面暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-discover.png` | `1920×1209` | `RGBA` | `101.4` (`R=102.0, G=102.4, B=99.8`) | Dark | 就绪 |
| Flutter 桌面暗色（参考） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/discover-recommend.png` | `1920×1209` | `RGBA` | `110.3` (`R=115.1, G=107.4, B=108.4`) | Dark | 就绪 |
| Flutter 移动暗色 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-discover.png` | `585×1209` | `RGBA` | `93.9` (`R=93.4, G=98.0, B=90.3`) | Dark | 就绪 |
| Flutter 移动暗色（参考） | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/discover-recommend.png` | `585×1209` | `RGBA` | `95.9` (`R=97.3, G=97.3, B=93.1`) | Dark | 就绪 |
| Flutter 桌面浅色 | 缺失（`desktop/` 下无浅色 Discover 实机图） | 预期 `1920×1209` | — | — | Light | 缺失 |
| Flutter 移动浅色 | 缺失（`mobile/` 下无浅色 Discover 实机图） | 预期 `585×1209` | — | — | Light | 缺失 |
| 组内旧 NSH 暗色 | `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_dark.png` | `1280×800` | `RGBA` | `89.7` (`R=89.6, G=93.7, B=85.9`) | Dark | 旧尺寸，不可混比 |
| 组内旧 NSH 浅色 | `nsh/migration/screenshots/group_discover_shell_real/nsh/discover_shell_light.png` | `1280×800` | `RGBA` | `193.8` (`R=194.5, G=198.6, B=188.3`) | Light | 旧尺寸，不可混比 |
| 组内旧四联图 | `nsh/migration/screenshots/group_discover_shell_real/compare/discover_dark_4panel.png` | `7740×1265` | `RGB` | `96.1` (`R=114.0, G=79.9, B=94.5`) | Dark | 前轮产物 |

## 5. 四组对照套件矩阵汇总

| 组别 | Flutter 基线 | NSH 原图 | 四联图路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 1. 浅色桌面 (`1920×1209`) | 缺失 | 未产出（预期 `nsh/r215_discover_desktop_light_1920x1209.png`） | 未生成（严禁跨尺寸/跨主题混比） | N/A | N/A | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | 缺失 | 未产出（预期 `nsh/r215_discover_mobile_light_585x1209.png`） | 未生成（严禁跨尺寸/跨主题混比） | N/A | N/A | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/tab-discover.png` (`1920×1209`) | 未产出（预期 `nsh/r215_discover_desktop_dark_1920x1209.png`） | 未生成（严禁跨尺寸混比） | N/A | N/A | `BLOCKED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/tab-discover.png` (`585×1209`) | 未产出（预期 `nsh/r215_discover_mobile_dark_585x1209.png`） | 未生成（严禁跨尺寸混比） | N/A | N/A | `BLOCKED` |

## 6. Top 5 差异说明

因沙盒 XPC/WindowServer 限制未产出 `1920×1209` / `585×1209` 四组真实 NSH 原图，且缺少浅色桌面/移动 Flutter Discover 基线，本轮未运行 `compare_parity.py`，无新的像素级 Top 5 差异数据（历史结构差异延续 `20261230-r216_hel-parity-discover-suite.md` 第 4 节）。

## 7. 阻塞原因与剩余解阻步骤

1. **阻塞原因**:
   - 当前会话无 `zeron mcp` 工具，且 `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` 因未注入 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 退出（`exit_code=1`）。
   - `client:run_command` 沙盒中 `nsh-macos-host` 无法连接 macOS WindowServer/XPC（`IORegisterForSystemPower failed`、`com.apple.hiservices-xpcservice` `Connection invalid`），`DiscoverShellR215.test.tsx` 桌面/移动两项测试均在 60s 后超时退出（`exit_code=1`）。
   - `nsh/migration/screenshots/flutter_latest/ptilo/{desktop,mobile}/` 缺少浅色主题 Discover 真实 Flutter 基线。
2. **剩余步骤（请在具备 GUI WindowServer 的宿主机终端或 Zeron Agent 会话执行）**:
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_discover_shell_real
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DiscoverShellR215.test.tsx
   ```
   产出 4 张原图后，先从真实 `vendor/ptilo` 补采浅色桌面 `1920×1209` 与浅色移动 `585×1209` Discover 基线，再逐组运行：
   ```bash
   /opt/homebrew/bin/uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "<flutter>" "<nsh>" "<out>" "<title>"
   ```
   生成四联图并回填 MAE、`Match(<=12)` 与 Top 5 差异。
