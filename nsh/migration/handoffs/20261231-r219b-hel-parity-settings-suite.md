# Handoff: `V29-R219B-HEL-PARITY-SETTINGS-SUITE` — 设置页明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-31`
- **Task**: `【V29-R219B-HEL-PARITY-SETTINGS-SUITE】设置页明暗双主题桌面/移动 4-Panel 对照套件`
- **Target Dir**: `nsh/migration/screenshots/group_settings_shell_real/`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成目录关联、任务卡核对、Zeron CLI 核查、**解除 NSH 打包静态资源越界阻塞**、隔离测试文件与 `compare/r219b/` 暗色桌面同主题参考四联图生成及 `3×4` 网格 Top 5 差异量化；因两项硬阻塞缺实时证据，严禁标为 `VERIFIED`：① macOS 沙盒 XPC 阻塞导致 `nsh-macos-host` 无法连入 WindowServer/XPC，且当前非 Zeron 会话导致 `ZERON_RUN_FILE`/`ZERON_MCP_URL` 缺失；② `flutter_latest/ptilo/{desktop,mobile}/` 缺失真实 Flutter **浅色** `settings-appearance.png` 基线，严禁跨尺寸/跨主题混比）

## 1. 关联任务卡核对（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md`）

- **`NSH-37`**（`backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`）：
  - `title`: `[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植`
  - `status`: `In Progress` | `ordinal`: `37000` | `dependencies`: `["NSH-36"]`
  - 注：`backlog/tasks/` 下存在另一张同 ID 卡 `nsh-37 - 主题与动态色-接入系统动态强调色-Dynamic-Color-与-EnergyUI-主题全量实测.md`。
- **`NSH-42`**（`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`）：
  - `title`: `移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area`
  - `status`: `In Progress` | `ordinal`: 未显式定义 | `dependencies`: `["NSH-32", "NSH-41"]`
- **承接历史交接**: `20261230-r216_hel-parity-settings-suite.md`、`20261231-r219-hel-clean-settings.md`

## 2. 本轮关键发现与解除的打包阻塞

1. **新发现 NSH 打包越界阻塞**：
   - `nsh/workbench/pages/ptilo_settings_page_visuals.tsx:1` 引用 `import localPreview from "../FeedCardsShowcase_cover_main.png";`。
   - 从 `nsh/migration/screenshots/group_settings_shell_real/` 启动测试时，NSH 0.11.1 (`9b9260c`) 在打包阶段直接报错：
     `../../../workbench/FeedCardsShowcase_cover_main.png is outside the app's directory /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real: the files an app imports ship with it, so move it inside`
2. **已在不碰源码的前提下解除该打包阻塞**：
   - 将 `nsh/workbench/FeedCardsShowcase_cover_main.png`（7431 bytes）复制至 `nsh/migration/screenshots/group_settings_shell_real/FeedCardsShowcase_cover_main.png`。
   - 在 `nsh/migration/screenshots/group_settings_shell_real/nsh.json` 的 `resolve.alias` 中新增 `"../FeedCardsShowcase_cover_main.png": "./FeedCardsShowcase_cover_main.png"`。
   - 复测后打包阶段顺利通过，测试进入 `open(...)` 启动宿主阶段。

## 3. 命令执行与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
   - `Data dir: /Users/glow/.zeron` | `Engine: running (pid 695)` | `IPC: not listening on 127.0.0.1:27654`
2. **`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`** → `exit_code=1`
   - `stderr`: `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session (or use zeron mcp list to manage configured servers)`
3. **`CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh --version`** → `exit_code=0`
   - `stdout`: `nsh 0.11.1 (9b9260c)`
4. **修复 `nsh.json` alias 前（隔离测试 `SettingsShellLightR219b.test.tsx` / `SettingsShellDarkR219b.test.tsx`）**：
   - `SettingsShellLightR219b.test.tsx` → `exit_code=1` (`645ms`)：`../../../workbench/FeedCardsShowcase_cover_main.png is outside the app's directory`
   - `SettingsShellDarkR219b.test.tsx` → `exit_code=1` (`326ms`)：`../../../workbench/FeedCardsShowcase_cover_main.png is outside the app's directory`
5. **修复 `nsh.json` alias 后 — 沙盒内默认网络关闭**：
   - `SettingsShellLightR219b.test.tsx` → `exit_code=1` (`4.9s`)：`open("./SettingsShellLightR215.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
6. **修复 `nsh.json` alias 后 — 放开网络（`RequiresNetworkAccess: true`）**：
   - `SettingsShellLightR219b.test.tsx` → `exit_code=1` (`1m 0s`)：
     `open("./SettingsShellLightR215.tsx"): the host did not connect in 60 s: IORegisterForSystemPower failed / Error received in message reply handler: Connection invalid / Connection Invalid error for service com.apple.hiservices-xpcservice.`
7. **暗色桌面同主题参考四联图（离线缓存 Pillow）**：
   ```bash
   /opt/homebrew/bin/uv run --offline --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     "nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" \
     "nsh/migration/screenshots/group_settings_shell_real/compare/r219b/settings_dark_desktop_ref_4panel.png" \
     "V29-R219B-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark)"
   ```
   - `exit_code=0`
   - `stdout`: `[COMPARE] V29-R219B-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark): MAE=18.09, Match(<=12)=54.0% -> nsh/migration/screenshots/group_settings_shell_real/compare/r219b/settings_dark_desktop_ref_4panel.png`
8. **`3×4` 网格 Top 5 差异量化（`/opt/homebrew/bin/uv run --offline --no-project --with pillow python`）** → `exit_code=0`

## 4. 四组对照套件矩阵汇总

| 组别 | Flutter 基线（精确文件名与尺寸） | NSH 原图（路径与尺寸） | 四联图输出路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 1. 浅色桌面 (`1920×1209`) | **缺失**（`flutter_latest/ptilo/desktop/` 无浅色 `settings-*.png`） | 旧图 `nsh/settings_shell_light.png` (`2560×1600`, Light)；`nsh/r219b/` 新图受 XPC 阻塞未产出 | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | **缺失**（`flutter_latest/ptilo/mobile/` 无浅色 `settings-*.png`） | **缺失**（`nsh/r219b/` 新图受 XPC 阻塞未产出） | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209`, Dark) | 旧图 `nsh/settings_shell_dark.png` (`2560×1600`, Dark，原生尺寸不同；`nsh/r219b/` 新图未产出) | `compare/r219b/settings_dark_desktop_ref_4panel.png`（LANCZOS 归一化参考） | `18.09` | `54.0%` | `REF ONLY / NOT VERIFIED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209`, Dark) | **缺失**（`nsh/r219b/` 新图受 XPC 阻塞未产出） | 未生成（严禁跨组混比） | — | — | `BLOCKED` |

## 5. Top 5 差异（`compare/r219b/settings_dark_desktop_ref_4panel.png`，`4×3` 网格）

1. `cell(1,0) x[0:640] y[302:604]`: `MAE=31.97`, `Match(<=12)=43.2%` — 左侧导航栏宽窄形态与主画布偏移。
2. `cell(0,0) x[0:640] y[0:302]`: `MAE=30.62`, `Match(<=12)=40.6%` — 左上角品牌区、顶栏标题与导航起点偏移。
3. `cell(2,0) x[0:640] y[604:906]`: `MAE=25.29`, `Match(<=12)=47.3%` — 左下导航项高度与底部间距差异。
4. `cell(1,1) x[640:1280] y[302:604]`: `MAE=24.76`, `Match(<=12)=45.4%` — 中部预览舞台占位内容与高亮差异。
5. `cell(2,2) x[1280:1920] y[604:906]`: `MAE=20.74`, `Match(<=12)=27.5%` — 右侧 Bento 卡片区绿色实心胶囊与描边层级差异（全图最低 Match）。

## 6. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机终端或有效 Zeron 会话执行）**:
  1. 直接在宿主终端运行（本轮已补齐 `nsh.json` 静态资源 alias，无需再改源码）：
     ```bash
     cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
       /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR219b.test.tsx
     CARGO_TARGET_DIR='/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target' \
       /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR219b.test.tsx
     ```
  2. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采真实 Flutter **浅色** `settings-appearance.png` 基线（桌面 `1920×1209`、移动 `585×1209`）。
  3. 4 组同尺寸同主题原图齐备后重跑 `compare_parity.py`，待 `Match(<=12) >= 95%` 后方可标为 `VERIFIED`。
- **本轮仅修改/新增（严格遵守边界）**:
  - `nsh/migration/screenshots/group_settings_shell_real/nsh.json`（仅新增 `resolve.alias` 封面图映射）
  - `nsh/migration/screenshots/group_settings_shell_real/FeedCardsShowcase_cover_main.png`（副本，7431 bytes）
  - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellLightR219b.test.tsx`
  - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR219b.test.tsx`
  - `nsh/migration/screenshots/group_settings_shell_real/compare/r219b/settings_dark_desktop_ref_4panel.png`
  - `nsh/migration/handoffs/20261231-r219b-hel-parity-settings-suite.md`
- 未修改任何源码（`nsh/workbench/`、`nsh/packages/`、`vendor/`、`flutter/`、`.nsh/`、共享热点文件）；未跨主题/跨尺寸混比；未执行 `git commit`。
