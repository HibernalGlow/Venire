# Handoff: `V29-R217J-HEL-PARITY-SETTINGS-SUITE` — 设置页明暗双主题桌面/移动 4-Panel 对照套件回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R217J-HEL-PARITY-SETTINGS-SUITE】设置页明暗双主题桌面/移动 4-Panel 对照套件`
- **Target Dir**: `nsh/migration/screenshots/group_settings_shell_real/`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成环境与 Zeron 状态核查、Flutter 基线与组内原图精确尺寸/亮度实测、双测试文件沙盒实跑诊断、隔离目录 `compare/r217j/` 暗色桌面端同主题参考四联图生成及 `3×4` 网格 Top 5 差异量化；因两项硬阻塞缺证据，严禁标为 `VERIFIED`：① macOS 沙盒与 Zeron `ZERON_RUN_FILE`/IPC 阻塞，无法完成 4 组真实 NSH 新截图实时采集；② `flutter_latest/ptilo/{desktop,mobile}/` 缺失真实 Flutter **浅色** `settings-appearance.png` 基线，且严格执行不跨尺寸/跨主题混比）

## 1. 关联任务卡核对（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md`）

- **`NSH-37`**（`backlog/tasks/nsh-37 - 小组件系统-VenireWidgetBoard-与-Settings-Bento-引擎移植.md`）：
  - `title`: `[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植`
  - `status`: `In Progress` | `ordinal`: `37000` | `dependencies`: `["NSH-36"]`
- **`NSH-42`**（`backlog/tasks/nsh-42 - 移动端适配-隐藏-Skwir-Tab-打通-Android-Freya-登录态与数据目录-接入-Predictive-Back-与-Safe-Area.md`）：
  - `title`: `移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area`
  - `status`: `In Progress` | `ordinal`: 未显式定义 | `dependencies`: `["NSH-32", "NSH-41"]`
- **承接历史交接**: `20261230-r215h_hel-parity-settings-dark.md`、`20261230-r215i_hel-parity-settings-light2.md`、`20261230-r215k_hel-parity-settings-mobile2.md`

## 2. 环境与 Zeron CLI 状态

- **关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。
- **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- **`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`** → `exit_code=1`
  - `stderr`: `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`

## 3. 执行命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
2. **`/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'`** → `exit_code=1`（`ZERON_RUN_FILE` 不存在）
3. **核实 Flutter 基线与组内 NSH 原图尺寸及明暗亮度（`python3` + Pillow）** → `exit_code=0`
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png`: `1920x1209`, `top_left=(30, 33, 26)`, `mean_lum=35.0`（Dark）
   - `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-theme.png`: `1920x1209`, `top_left=(30, 33, 26)`, `mean_lum=29.8`（Dark）
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png`: `585x1209`, `top_left=(17, 20, 14)`, `mean_lum=45.4`（Dark）
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-index.png`: `585x1209`, `top_left=(17, 20, 14)`, `mean_lum=62.7`（Dark）
   - `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-theme.png`: `585x1209`, `top_left=(17, 20, 14)`, `mean_lum=41.5`（Dark）
   - `nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png`: `2560x1600`, `top_left=(38, 40, 35)`, `mean_lum=33.1`（Dark）
   - `nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png`: `2560x1600`, `top_left=(250, 250, 242)`, `mean_lum=158.2`（Light）
   - `nsh/migration/screenshots/group_settings_shell_real/nsh/{r215,r215h,r215i,r215k,r216,r217}/`: 均为空目录，无新 PNG。
4. **沙盒内直接运行 NSH 截图测试（`RequiresNetworkAccess: false`）**:
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR215.test.tsx` → `exit_code=1` (`411ms`)
     - `stderr`: `open("./SettingsShellLightR215.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
   - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx` → `exit_code=1` (`451ms`)
     - `stderr`: `open("./SettingsShellDarkR215h.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
5. **沙盒内放开网络（`RequiresNetworkAccess: true`）复测**:
   - `SettingsShellLightR215.test.tsx` → `exit_code=1` (`1m 0s`)
     - `stderr`: `open("./SettingsShellLightR215.tsx"): the host did not connect in 60 s: nsh-macos-host[75234:22349951] IORegisterForSystemPower failed / nsh-macos-host[75234:22349968] Connection Invalid error for service com.apple.hiservices-xpcservice. / Error received in message reply handler: Connection invalid`
6. **隔离目录 `compare/r217j/` 暗色桌面端同主题参考四联图生成**:
   ```bash
   mkdir -p nsh/migration/screenshots/group_settings_shell_real/compare/r217j && uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py \
     "nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" \
     "nsh/migration/screenshots/group_settings_shell_real/compare/r217j/settings_dark_desktop_ref_4panel.png" \
     "V29-R217J-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark)"
   ```
   - `exit_code=0`
   - `stdout`: `[COMPARE] V29-R217J-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark): MAE=18.09, Match(<=12)=54.0% -> nsh/migration/screenshots/group_settings_shell_real/compare/r217j/settings_dark_desktop_ref_4panel.png`
7. **`3×4` 网格 Top 5 差异量化（`python3` + Pillow）** → `exit_code=0`

## 4. 四组对照套件矩阵汇总

| 组别 | Flutter 基线（精确文件名与尺寸） | NSH 原图（路径与尺寸） | 四联图输出路径 | MAE | Match(`<=12`) | 状态 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 1. 浅色桌面 (`1920×1209`) | **缺失**（`flutter_latest/ptilo/desktop/` 无浅色 `settings-*.png`） | 已有旧图 `nsh/settings_shell_light.png` (`2560×1600`, Light)；新图采集失败 | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 2. 浅色移动 (`585×1209`) | **缺失**（`flutter_latest/ptilo/mobile/` 无浅色 `settings-*.png`） | **缺失**（新图采集失败） | 未生成（严禁跨主题/跨尺寸混比） | — | — | `BLOCKED` |
| 3. 暗色桌面 (`1920×1209`) | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209`, Dark) | `nsh/settings_shell_dark.png` (`2560×1600`, Dark，同主题但原生尺寸不同；新图采集失败) | `compare/r217j/settings_dark_desktop_ref_4panel.png`（LANCZOS 归一化参考） | `18.09` | `54.0%` | `REF ONLY / NOT VERIFIED` |
| 4. 暗色移动 (`585×1209`) | `flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209`, Dark) | **缺失**（新图采集失败） | 未生成（严禁跨组混比） | — | — | `BLOCKED` |

## 5. Top 5 差异（基于 `compare/r217j/settings_dark_desktop_ref_4panel.png` `3×4` 网格量化）

1. `cell(1,0) x[0:640] y[302:604]`: `MAE=31.97`, `Match(<=12)=43.2%` — 左侧导航栏宽窄形态与主画布偏移。
2. `cell(0,0) x[0:640] y[0:302]`: `MAE=30.62`, `Match(<=12)=40.6%` — 左上角品牌区、顶栏标题与导航起点向右偏移。
3. `cell(2,0) x[0:640] y[604:906]`: `MAE=25.29`, `Match(<=12)=47.3%` — 左下导航项高度与底部间距差异。
4. `cell(1,1) x[640:1280] y[302:604]`: `MAE=24.76`, `Match(<=12)=45.4%` — 中部预览舞台占位内容与高亮差异。
5. `cell(2,2) x[1280:1920] y[604:906]`: `MAE=20.74`, `Match(<=12)=27.5%` — 右侧 Bento 卡片区高饱和绿色实心胶囊与描边层级差异（全图最低 Match）。

## 6. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机或恢复 Zeron IPC/grant 后执行）**:
  1. 在非沙盒宿主机终端（可访问 `com.apple.hiservices-xpcservice` / WindowServer）运行：
     - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR215.test.tsx`
     - `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx`
  2. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采真实 Flutter **浅色** `settings-appearance.png` 基线（桌面 `1920×1209`、移动 `585×1209`）。
  3. 补齐同尺寸同主题四组原图后，重跑 `compare_parity.py` 产出正式 4-Panel 对照套件，待 `Match(<=12) >= 95%` 后方可标为 `VERIFIED`。
- **修改边界**:
  - 仅新增/更新：
    - `nsh/migration/screenshots/group_settings_shell_real/compare/r217j/settings_dark_desktop_ref_4panel.png`
    - `nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`
  - 未修改任何源码、`vendor/`、`.nsh/`、共享热点文件；未跨主题/跨尺寸混比；未执行 `git commit`。

## 7. `V29-R217K-HEL-PARITY-SETTINGS-SUITE` 独立复核回执（`2026-12-30`）

- **Status**: `PARTIAL / NOT VERIFIED`（缺实时 4 组 NSH 新图及 Flutter 浅色基线，严禁标为 `VERIFIED`）
- **关联任务卡核对**:
  - `NSH-37`（存在两张同 ID 卡，`ordinal: 37000`）：
    - `[主题与动态色] 接入系统动态强调色（Dynamic Color）与 EnergyUI 主题全量实测`（`dependencies: []`）
    - `[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植`（`dependencies: ["NSH-36"]`）
  - `NSH-42`：`移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area`（`ordinal`: 未显式定义，`dependencies: ["NSH-32", "NSH-41"]`）
- **命令与退出码**:
  1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）
  2. `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'` → `exit_code=1`（`Error: could not read ZERON_RUN_FILE (...): No such file or directory (os error 2)`）
  3. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR215.test.tsx` → `exit_code=1`（`446ms`，`cannot start a dev server: Operation not permitted (os error 1)`）
  4. `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx` → `exit_code=1`（`290ms`，`cannot start a dev server: Operation not permitted (os error 1)`）
  5. `uv run --no-project --with pillow python` 基线/原图尺寸与亮度复核 → `exit_code=0`：
     - `flutter_latest/ptilo/desktop/settings-appearance.png`: `1920×1209`, `top_left=(30, 33, 26)`, `mean_lum=34.8`（Dark）
     - `flutter_latest/ptilo/desktop/settings-theme.png`: `1920×1209`, `top_left=(30, 33, 26)`, `mean_lum=29.6`（Dark）
     - `flutter_latest/ptilo/mobile/settings-appearance.png`: `585×1209`, `top_left=(17, 20, 14)`, `mean_lum=45.2`（Dark）
     - `flutter_latest/ptilo/mobile/settings-index.png`: `585×1209`, `top_left=(17, 20, 14)`, `mean_lum=62.6`（Dark）
     - `flutter_latest/ptilo/mobile/settings-theme.png`: `585×1209`, `top_left=(17, 20, 14)`, `mean_lum=41.2`（Dark）
     - `group_settings_shell_real/nsh/settings_shell_dark.png`: `2560×1600`, `top_left=(38, 40, 35)`, `mean_lum=33.1`（Dark）
     - `group_settings_shell_real/nsh/settings_shell_light.png`: `2560×1600`, `top_left=(250, 250, 242)`, `mean_lum=158.0`（Light）
  6. 暗色桌面同主题参考四联图（独立输出路径，未覆盖并行产物）：
     `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py "nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" "nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" "nsh/migration/screenshots/group_settings_shell_real/compare/r217k_hel_suite_dark_desktop_ref_4panel.png" "V29-R217K-HEL Dark Desktop REF (FL 1920x1209 Dark vs NSH 2560x1600 Dark)"` → `exit_code=0`
     - `MAE=18.09`, `Match(<=12)=54.0%`
- **Top 5 差异（`4×3` 网格，`r217k_hel_suite_dark_desktop_ref_4panel.png`）**:
  1. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=31.97`, `Match(<=12)=43.2%`
  2. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=30.62`, `Match(<=12)=40.6%`
  3. `cell(2,0)` `x[0:640] y[604:906]`: `MAE=25.29`, `Match(<=12)=47.3%`
  4. `cell(1,1)` `x[640:1280] y[302:604]`: `MAE=24.76`, `Match(<=12)=45.4%`
  5. `cell(2,2)` `x[1280:1920] y[604:906]`: `MAE=20.74`, `Match(<=12)=27.5%`
- **本轮新增产物**:
  - `nsh/migration/screenshots/group_settings_shell_real/compare/r217k_hel_suite_dark_desktop_ref_4panel.png`
  - 追加本节至 `nsh/migration/handoffs/20261230-r216_hel-parity-settings-suite.md`
- **剩余步骤**:
  1. 在非沙盒宿主机或恢复 Zeron `ZERON_RUN_FILE`/IPC 后执行 `SettingsShellLightR215.test.tsx` 与 `SettingsShellDarkR215h.test.tsx` 采集 4 组同尺寸（桌面 `960×605@2x`、移动 `293×605@2x`）实时 NSH 截图。
  2. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采真实 Flutter 浅色 `settings-appearance.png` 基线（桌面 `1920×1209`、移动 `585×1209`）。
  3. 严禁跨主题/跨尺寸混比；待 4 组正式四联图齐备且 `Match(<=12) >= 95%` 后再标为 `VERIFIED`。
- **边界确认**: 未修改任何源码、`vendor/`、`.nsh/`、共享热点文件；未执行 `git commit`。
