# Handoff: `V29-R220-HEL-PARITY-SETTINGS-SUITE` — 设置页明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-31`
- **Task**: `【V29-R220-HEL-PARITY-SETTINGS-SUITE】设置页明暗双主题桌面/移动 4-Panel 对照套件`
- **Target Dir**: `nsh/migration/screenshots/group_settings_shell_real/`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成目录关联、Zeron CLI 与 NSH 版本核查、任务卡与历史交接核对、隔离测试文件创建、`compare/r220/` 暗色桌面同主题参考四联图生成及 `4×3` 网格 Top 5 差异量化；因两项硬阻塞缺实时同尺寸证据，严禁标为 `VERIFIED`：① 沙盒内 macOS XPC 阻塞导致 `nsh-macos-host` 无法连入 WindowServer/XPC，且当前非 Zeron 会话缺失 `ZERON_RUN_FILE`/`ZERON_MCP_URL`；② `flutter_latest/ptilo/{desktop,mobile}/` 缺失真实 Flutter **浅色** `settings-appearance.png` 基线，严禁跨尺寸/跨主题混比）

## 1. 关联任务卡与承接交接核对

- **`NSH-37`**（`backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`）：
  - `title`: `[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植`
  - `status`: `In Progress` | `ordinal`: `37000` | `dependencies`: `["NSH-36"]`
  - 注：`backlog/tasks/` 下存在另一张同 ID 卡 `nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`。
- **`NSH-42`**（`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`）：
  - `title`: `移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area`
  - `status`: `In Progress` | `ordinal`: 未显式定义 | `dependencies`: `["NSH-32", "NSH-41"]`
- **承接历史交接**: `20261231-r219b-hel-parity-settings-suite.md`（上一轮已补齐 `nsh.json` 的 `"../FeedCardsShowcase_cover_main.png": "./FeedCardsShowcase_cover_main.png"` alias 与封面副本，本轮直接复用零依赖 shim harness，打包阶段已通过）

## 2. 命令执行与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
   - `Data dir: /Users/glow/.zeron` | `Engine: running (pid 695)` | `IPC: listening on 127.0.0.1:27654`
2. **`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`** → `exit_code=1`
   - `stderr`: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
3. **`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`** → `exit_code=0`
   - `stdout`: `nsh 0.11.1 (9b9260c)`
4. **基线与现有 NSH 原图尺寸核查** → `exit_code=0`
   - `flutter_latest/ptilo/desktop/settings-appearance.png`: `(1920, 1209) RGBA` (Dark)
   - `flutter_latest/ptilo/mobile/settings-appearance.png`: `(585, 1209) RGBA` (Dark)
   - `group_settings_shell_real/nsh/settings_shell_light.png`: `(2560, 1600) RGBA` (Light)
   - `group_settings_shell_real/nsh/settings_shell_dark.png`: `(2560, 1600) RGBA` (Dark)
5. **隔离采集 `SettingsShellLightR220.test.tsx`**（`RequiresNetworkAccess: true`）→ `exit_code=1` (`1m 0s`)
   ```bash
   CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
     /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR220.test.tsx
   ```
   - `stderr`:
     `open("./SettingsShellLightR215.tsx"): the host did not connect in 60 s:`
     `IORegisterForSystemPower failed`
     `Connection Invalid error for service com.apple.hiservices-xpcservice.`
     `Error received in message reply handler: Connection invalid`
   - 因同一宿主 XPC 阻塞影响所有 `nsh test --target macos` 调用，`SettingsShellDarkR220.test.tsx` 已就绪待宿主机执行，未重复空等 60s。
6. **暗色桌面同主题参考四联图（离线缓存 Pillow）** → `exit_code=0`
   ```bash
   /opt/homebrew/bin/uv run --offline --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     "nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" \
     "nsh/migration/screenshots/group_settings_shell_real/compare/r220/settings_dark_desktop_ref_4panel.png" \
     "V29-R220-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark)"
   ```
   - `stdout`: `[COMPARE] V29-R220-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark): MAE=18.09, Match(<=12)=54.0% -> nsh/migration/screenshots/group_settings_shell_real/compare/r220/settings_dark_desktop_ref_4panel.png`
7. **`4×3` 网格 Top 5 差异量化** → `exit_code=0`

## 3. 四组对照套件矩阵汇总

| 组别 | Flutter 基线（精确文件名与尺寸） | NSH 原图（路径与尺寸） | 四联图输出路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 1. 浅色桌面 (`1920×1209`) | **缺失**（`flutter_latest/ptilo/desktop/` 无浅色 `settings-*.png`） | 旧图 `nsh/settings_shell_light.png` (`2560×1600`, Light)；`nsh/r220/` 新图受 XPC 阻塞未产出 | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | **缺失**（`flutter_latest/ptilo/mobile/` 无浅色 `settings-*.png`） | **缺失**（`nsh/r220/` 新图受 XPC 阻塞未产出） | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209`, Dark) | 旧图 `nsh/settings_shell_dark.png` (`2560×1600`, Dark，原生尺寸不同；`nsh/r220/` 新图待宿主机执行) | `compare/r220/settings_dark_desktop_ref_4panel.png`（LANCZOS 归一化参考） | `18.09` | `54.0%` | `REF ONLY / NOT VERIFIED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209`, Dark) | **缺失**（`nsh/r220/` 新图待宿主机执行） | 未生成（严禁跨组混比） | — | — | `BLOCKED` |

## 4. Top 5 差异（`compare/r220/settings_dark_desktop_ref_4panel.png`，`4×3` 网格）

1. `cell(1,0) x[0:640] y[302:604]`: `MAE=31.97`, `Match(<=12)=43.2%`
2. `cell(0,0) x[0:640] y[0:302]`: `MAE=30.62`, `Match(<=12)=40.6%`
3. `cell(2,0) x[0:640] y[604:906]`: `MAE=25.29`, `Match(<=12)=47.3%`
4. `cell(1,1) x[640:1280] y[302:604]`: `MAE=24.76`, `Match(<=12)=45.4%`
5. `cell(2,2) x[1280:1920] y[604:906]`: `MAE=20.74`, `Match(<=12)=27.5%`

## 5. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机终端或有效 Zeron 会话执行）**:
  1. 在宿主终端依次执行：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
       /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR220.test.tsx
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
       /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR220.test.tsx
     ```
  2. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采真实 Flutter **浅色** `settings-appearance.png` 基线（桌面 `1920×1209`、移动 `585×1209`）。
  3. 4 组同尺寸同主题原图齐备后重跑 `compare_parity.py`，待 `Match(<=12) >= 95%` 后方可标为 `VERIFIED`。
- **本轮仅新增（严格遵守边界）**:
  - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellLightR220.test.tsx`
  - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR220.test.tsx`
  - `nsh/migration/screenshots/group_settings_shell_real/compare/r220/settings_dark_desktop_ref_4panel.png`
  - `nsh/migration/handoffs/20261231-r220-hel-parity-settings-suite.md`
- 未修改任何源码（`nsh/workbench/`、`nsh/packages/`、`vendor/`、`flutter/`、`.nsh/`、共享热点文件）；未跨主题/跨尺寸混比；未执行 `git commit`。
