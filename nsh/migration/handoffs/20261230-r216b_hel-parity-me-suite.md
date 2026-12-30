# V29-R217B-HEL-PARITY-ME-SUITE 回执（`group_me_shell_real`）

- **状态**：`BLOCKED`（**NOT VERIFIED** — 沙盒内 `zeron tool call run_command` 缺 `ZERON_RUN_FILE` 读取权限，备用 `paseo` 被沙盒阻断，直跑 `nsh test --target macos --offline` 因沙盒阻断 macOS WindowServer / HIServices XPC 超时；且 `flutter_latest/ptilo/` 下缺浅色主题 `tab-me` 桌面与移动基线，严禁跨主题/跨尺寸混比）
- **截图组目录**：`nsh/migration/screenshots/group_me_shell_real/`
- **边界遵守**：仅核实 `group_me_shell_real/` 与既有产物，并更新本回执 `nsh/migration/handoffs/20261230-r216b_hel-parity-me-suite.md`；未碰任何业务源码、`vendor/`、`.nsh/` 或既有 PNG，未执行 `git commit`。

## 1. 命令与退出码（本轮实测）

| 步骤 | 命令 | 退出码 | 关键输出 / 结论 |
| --- | --- | --- | --- |
| 关联目录 | `client:connect_folders` (`/Users/glow/Base/Code/Freya/Venire`, `/Users/glow/.local/zeron-cli`, `/Users/glow/.zeron`) | 成功 | 三处均为 `NEWLY_CONNECTED` |
| Zeron 状态检查 | `/Users/glow/.local/zeron-cli/zeron status` (`RequiresNetworkAccess: true`) | `0` | `Engine: running (pid 695)`、`Mode: synced`、`IPC: listening on 127.0.0.1:27654` |
| Zeron 终端调用 | `echo '{"command":"echo ZERON_OK && uname -a"}' \| /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)` |
| Paseo 备用探测 | `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" /Users/glow/.local/paseo-cli/node_modules/.bin/paseo workspace list --host 127.0.0.1:6767 --json 2>&1 \| head -n 40` | `0` | `/bin/sh: /Users/glow/.local/paseo-cli/node_modules/.bin/paseo: Operation not permitted` |
| NSH 截图测试 | `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx` (`RequiresNetworkAccess: true`) | `9`（超时后终止） | dev server 启动，但桌面用例 60s 内无法连接 `nsh-macos-host`：`IORegisterForSystemPower failed`、`Connection Invalid error for service com.apple.hiservices-xpcservice.` |
| 基线尺寸与极性核查 | `python3 - << 'EOF' ... EOF`（PIL） | `0` | 确认 `tab-me`/`me-edit` 基线均为 `DARK`，`flutter_latest/` 全部 12 张 `*light*.png` 均非 `me` 页面 |
| 既有截图像素采样与参考计算 | `python3 - << 'EOF' ... EOF`（PIL + numpy） | `0` | `me_shell_light.png` 顶栏 RGB `[245.9, 247.3, 237.0]`，中段 RGB `[235.9, 239.0, 226.0]`，Hero 局部 `[191.8, 193.9, 183.9]`（受白底边缘影响，目视核实卡片本体为深底）；历史缩放参考 `me_shell_dark.png` vs `tab-me.png` -> `MAE=32.06`, `Match(<=12)=51.43%` |
| `compare_parity.py` 4-Panel | **未执行** | N/A | 本轮 4 张新 NSH 原图未能采集，且缺浅色 Flutter `tab-me` 桌面/移动基线 |

## 2. 已核实的精确基线与既有产物

### Flutter 基线（`nsh/migration/screenshots/flutter_latest/ptilo/`）
- `flutter_latest/ptilo/desktop/tab-me.png`：`1920x1209`，606,624 B，`lum=51.5`，**DARK**
- `flutter_latest/ptilo/mobile/tab-me.png`：`585x1209`，281,512 B，`lum=61.8`，**DARK**
- `flutter_latest/ptilo/desktop/me-edit.png`：`1920x1209`，1,310,072 B，`lum=50.8`，**DARK**
- `flutter_latest/ptilo/mobile/me-edit.png`：`585x1209`，280,263 B，`lum=47.6`，**DARK**
- **浅色基线缺失**：`flutter_latest/` 下 12 张 `*light*.png` 仅覆盖 `detail`、`feed_cards`、`local_ranking`、`search`、`topbar`、`bubbles`、`sidebar`，**无任何浅色 Flutter `tab-me` 桌面或移动基线**。

### 组内既有 NSH 实图与四联图（`nsh/migration/screenshots/group_me_shell_real/`）
- `nsh/me_shell_dark.png`：`2560x1600`，436,332 B，`lum=33.6`，**DARK**
- `nsh/me_shell_light.png`：`2560x1600`，435,489 B，`lum=222.0`，**LIGHT**
- `compare/me_dark_4panel.png`：`7740x1265`，2,095,123 B，`lum=41.6`，**DARK**
- `compare/me_dark_desktop_existing_4panel.png`：`7740x1265`，2,096,217 B，`lum=41.6`，**DARK**
- `nsh/r216b/`、`compare/r216b/`：均为空目录（待无沙盒 GUI 终端采集）

### 已就绪的零依赖 Harness
- `nsh/migration/screenshots/group_me_shell_real/MeSuiteR216b.tsx`（自适应桌面/移动 + `id:toggle-theme` 明暗切换，`nsh.json` 零外部依赖 shim）
- `nsh/migration/screenshots/group_me_shell_real/MeSuiteR216b.test.tsx`（覆盖桌面 `960x605` -> `1920x1210`、移动 `293x605` -> `586x1210` 的 Dark/Light 共 4 组，输出至 `nsh/r216b/`）

## 3. 四组目标矩阵与指标

| 组别 | 逻辑/物理目标 | Flutter 基线 | NSH 实图路径 | 四联图路径 | MAE | Match(<=12) |
| --- | --- | --- | --- | --- | --- | --- |
| 浅色桌面 | `960x605` -> `1920x1210` | **缺失**（无浅色 `tab-me`） | `nsh/r216b/me_light_desktop_960x605.png`（未生成） | `compare/r216b/me_light_desktop_4panel.png`（缺基线） | `N/A` | `N/A` |
| 浅色移动 | `293x605` -> `586x1210` | **缺失**（无浅色 `tab-me`） | `nsh/r216b/me_light_mobile_293x605.png`（未生成） | `compare/r216b/me_light_mobile_4panel.png`（缺基线） | `N/A` | `N/A` |
| 暗色桌面 | `960x605` -> `1920x1210` | `flutter_latest/ptilo/desktop/tab-me.png` (`1920x1209`, DARK) | `nsh/r216b/me_dark_desktop_960x605.png`（未生成） | `compare/r216b/me_dark_desktop_4panel.png`（未生成） | `N/A` | `N/A` |
| 暗色移动 | `293x605` -> `586x1210` | `flutter_latest/ptilo/mobile/tab-me.png` (`585x1209`, DARK) | `nsh/r216b/me_dark_mobile_293x605.png`（未生成） | `compare/r216b/me_dark_mobile_4panel.png`（未生成） | `N/A` | `N/A` |

> 历史参考（非同尺寸、非本轮重跑）：既有 `me_shell_dark.png` (`2560x1600`) 缩放至 `1920x1209` 对比 `tab-me.png` (`1920x1209`) -> `MAE=32.06`, `Match(<=12)=51.43%`。

## 4. Top 5 已知差异（目视核实自 `me_shell_light.png` 与 `me_dark_4panel.png`）

1. **浅色模式 Account Hero 卡片深底缺陷**：`me_shell_light.png` 整体背景为浅色，但账号 Hero 卡片本体仍为深底，深色用户名与副标题几乎不可读，仅绿色按钮、`已登录` 徽章与浅绿头像底可见。
2. **顶部下载进度条与状态徽章导致纵向整体下移**：NSH 在 4 个快捷统计卡下方多出全局下载进度条、`共享站点 1 · 进行 1 · 完成 1` 与 `运行健康 100`，使 `我的工作台` 以下区域相对 Flutter 基线明显下移。
3. **左侧壳层导航栏缺失**：独立 harness 仅挂载 `PtiloMePage` 主体，缺少 Flutter 桌面端左侧 Navigation Rail。
4. **Mock 数据与预览缩略图不一致**：Flutter 基线展示 `canwang` / `30` / `41` 及 3 张真实作品缩略图；NSH 为 mock 数据 `明澈` / `128` / `36` 及 `暂无收藏本地缓存预览` 空态。
5. **分辨率错配 & 历史 Flutter 溢出条纹**：既有 `me_shell_*.png` 为 `2560x1600` 而非 `1920x1209`；另 Flutter 实时基线在主题/Dock 区域存在已知黄黑溢出条纹（NSH 已正常排版，未复制该缺陷）。

## 5. 解除阻塞的剩余步骤

1. 在具备 macOS GUI/WindowServer 权限的无沙盒终端执行：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_me_shell_real
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx
   ```
2. 采集完成后生成暗色桌面与暗色移动四联图：
   ```bash
   cd /Users/glow/Base/Code/Freya/Venire
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/desktop/tab-me.png" "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_desktop_960x605.png" "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_desktop_4panel.png" "R217B Me Dark Desktop (1920x1209)"
   uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/mobile/tab-me.png" "nsh/migration/screenshots/group_me_shell_real/nsh/r216b/me_dark_mobile_293x605.png" "nsh/migration/screenshots/group_me_shell_real/compare/r216b/me_dark_mobile_4panel.png" "R217B Me Dark Mobile (585x1209)"
   ```
3. 补采 **Flutter 浅色 `tab-me` 桌面 (`1920x1209`) 与移动 (`585x1209`) 基线** 后再生成浅色四联图；另开源码任务修复浅色模式下 `PtiloMePage` Account Hero 卡片深底问题。

## 6. V29-R217F 复核补充（2026-12-30 07:52 -08:00）

- **状态**：仍为 `BLOCKED`（**NOT VERIFIED**）。
- **连接与 Zeron 复测**：已通过 `client:connect_folders` 关联 `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron`（三处均返回 `NEWLY_CONNECTED`）。
  - `/Users/glow/.local/zeron-cli/zeron status`（`RequiresNetworkAccess: true`）退出码 `0`：`Engine: running (pid 695)`、`Mode: synced`、`IPC: listening on 127.0.0.1:27654`。
  - `echo '{"command":"echo ZERON_OK && uname -a"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` 退出码 `1`：`Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`。
  - `ls -ld /Volumes/BOX/rossi-target` 退出码 `1`：`Operation not permitted`。
- **目录与基线复核**：
  - `nsh/migration/screenshots/group_me_shell_real/nsh/r216b/` 与 `compare/r216b/` 仍为空。
  - `flutter_latest/ptilo/desktop/tab-me.png`：`1920x1209`, `606624B`, `lum=51.4`（DARK）；`mobile/tab-me.png`：`585x1209`, `281512B`, `lum=61.7`（DARK）；`flutter_latest/` 下 12 张 `*light*.png` 仍无任何浅色 `tab-me` 基线。
  - 既有参考复算（`me_shell_dark.png` `2560x1600` 缩放到 `1920x1209` vs `tab-me.png`）：`MAE=32.06`, `Match(<=12)=51.43%`。
  - `me_shell_light.png` 区域采样复核：顶栏 `(242.9, 244.3, 234.0)`、中段 `(232.7, 236.0, 222.9)`、Hero 卡片中心 `(147.6, 151.8, 139.9)`（深底缺陷仍在）。
- **未改动边界**：未碰任何源码、`vendor/`、`.nsh/` 或既有 PNG，未执行 `git commit`。

## 7. V29-R217K 续跑复核补充（2026-12-31 01:36 +09:00）

- **状态**：仍为 `BLOCKED`（**NOT VERIFIED** — 本轮已完成目录关联、`zeron status`、基线尺寸/极性核验与 `MeSuiteR216b.test.tsx` 实测，但仍受三重环境/基线阻塞：1）非 Zeron agent session 下 `ZERON_RUN_FILE` / `ZERON_MCP_URL` 未注入；2）`client:run_command` 沙盒阻断 `nsh-macos-host` 连接 macOS WindowServer / HIServices XPC；3）`flutter_latest/ptilo/` 缺失浅色 `tab-me` 桌面与移动基线）。
- **命令与退出码（本轮实测）**：
  - `client:connect_folders` (`/Users/glow/Base/Code/Freya/Venire`, `/Users/glow/.local/zeron-cli`, `/Users/glow/.zeron`) -> 均返回 `NEWLY_CONNECTED`。
  - `/Users/glow/.local/zeron-cli/zeron status` -> 退出码 `0`：`Engine: running (pid 695)`、`Mode: synced`、`IPC: not listening on 127.0.0.1:27654`。
  - `echo '{"command":"echo ZERON_OK && uname -a"}' | /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` (`RequiresNetworkAccess: true`) -> 退出码 `1`：`Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use \`zeron mcp list\` to manage configured servers)`。
  - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version` -> `nsh 0.11.1 (9b9260c)`（`uv: command not found`，改用内置 `python3` + PIL/numpy 核验）。
  - `ls -la /Volumes/BOX/rossi-target` -> `Operation not permitted`。
  - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target CARGO_INCREMENTAL=0 CARGO_BUILD_JOBS=1 COPYFILE_DISABLE=1 /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline MeSuiteR216b.test.tsx`（无网络权限） -> 退出码 `1`：`open("./MeSuiteR216b.tsx"): cannot start a dev server: Operation not permitted (os error 1)`。
  - 同上命令（`RequiresNetworkAccess: true`） -> 退出码 `9`（桌面用例 60s 超时后主动终止）：`the host did not connect in 60 s` / `IORegisterForSystemPower failed` / `Connection Invalid error for service com.apple.hiservices-xpcservice.` / `Error received in message reply handler: Connection invalid`。
- **本轮 `python3` 实测基线与既有产物核验**（退出码 `0`）：
  - `flutter_latest/ptilo/desktop/tab-me.png`：`1920x1209`, `606624B`, `lum=51.6`, `DARK`
  - `flutter_latest/ptilo/mobile/tab-me.png`：`585x1209`, `281512B`, `lum=61.9`, `DARK`
  - `flutter_latest/ptilo/desktop/me-edit.png`：`1920x1209`, `1310072B`, `lum=50.8`, `DARK`
  - `flutter_latest/ptilo/mobile/me-edit.png`：`585x1209`, `280263B`, `lum=47.6`, `DARK`
  - `group_me_shell_real/nsh/me_shell_dark.png`：`2560x1600`, `436332B`, `lum=33.6`, `DARK`
  - `group_me_shell_real/nsh/me_shell_light.png`：`2560x1600`, `435489B`, `lum=222.0`, `LIGHT`（背景 `[249.0, 250.0, 240.0]` vs Hero 卡片 `[32.5, 37.4, 27.1]`，确认深底缺陷）
  - `group_me_shell_real/compare/me_dark_4panel.png`：`7740x1265`, `2095123B`, `lum=41.6`, `DARK`
  - `group_me_shell_real/compare/me_dark_desktop_existing_4panel.png`：`7740x1265`, `2096217B`, `lum=41.6`, `DARK`
  - `nsh/r216b/` 与 `compare/r216b/` 均为空目录；`flutter_latest/` 全部 12 张 `*light*.png` 仍无浅色 `tab-me` 基线。
  - 既有参考复算（`me_shell_dark.png` `2560x1600` 缩放至 `1920x1209` vs `tab-me.png`）：`MAE=32.06`, `Match(<=12)=51.43%`（仅历史参考，不作为本轮同尺寸结论）。
- **未改动边界**：仅追加本节回执，未修改任何源码、`vendor/`、`.nsh/` 或既有 PNG，未执行 `git commit`。
