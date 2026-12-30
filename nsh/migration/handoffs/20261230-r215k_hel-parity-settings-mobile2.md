# Handoff: `V29-R215K-HEL-PARITY-SETTINGS-MOBILE2` — 设置页移动端二轮真实截图与 4-Panel 对照回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R215K-HEL-PARITY-SETTINGS-MOBILE2】设置页移动端二轮真实截图与 4-Panel 对照`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成组内原图与 Flutter 基线精确尺寸核实、桌面端 `r215k` 4-Panel 四联图重跑与 `3×4` 网格 Top 5 差异量化及目视检查；存在两项硬阻塞：① 沙盒阻断 NSH dev server 回环绑定（`Operation not permitted (os error 1)`）且 Zeron CLI 缺失 `ZERON_RUN_FILE` / IPC 未监听 `127.0.0.1:27654`，无法实时采集桌面 `1920×1210` 与移动 `586×1210` NSH 新图；② 组内 `group_settings_shell_real/nsh/` 无移动端 NSH 原图，且严格遵循不跨组混比原则，缺证据严禁标为 `VERIFIED`）

## 1. 关联任务卡核对（按 `.agents/skills/flutter-to-nsh-migration/SKILL.md`）

- **`NSH-42`**: `移动端适配：隐藏 Skwir Tab、打通 Android Freya 登录态与数据目录、接入 Predictive Back 与 Safe Area`（`status: In Progress`, `dependencies: [NSH-32, NSH-41]`, `ordinal`: 文件 frontmatter 未显式定义）
- **`NSH-37`**: `[小组件系统] VenireWidgetBoard、Layer 3 检查器、堆叠容器与 Settings Bento 引擎移植`（`status: In Progress`, `ordinal: 37000`, `dependencies: [NSH-36]`）
- **历史交接**: 承接 `20261230-r215h_hel-parity-settings-dark.md`、`20261230-r215i_hel-parity-settings-light2.md`（均因沙盒 dev server / Zeron IPC 阻塞与移动端原图缺失维持 `PARTIAL / NOT VERIFIED`）。

## 2. 环境与 Zeron CLI 状态

- **关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。
- **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - **`IPC: not listening on 127.0.0.1:27654`**

## 3. 执行命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`**
   - `exit_code`: `0`
2. **核实 Flutter 基线与组内 NSH 原图精确尺寸（`uv run --no-project --with pillow python`）**
   - `exit_code`: `0`
   - 结果：
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png`: `1920×1209`, `RGBA`, `331,674` bytes（深色 `ptiloSage`）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png`: `585×1209`, `RGBA`, `173,638` bytes（深色 `ptiloSage`）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-index.png`: `585×1209`, `RGBA`, `152,796` bytes（深色 `ptiloSage`）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png`: `2560×1600`, `RGBA`, `524,358` bytes（桌面端深色 NSH）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png`: `2560×1600`, `RGBA`, `418,068` bytes（桌面端浅色 NSH）
     - `group_settings_shell_real/nsh/{r215,r215h,r215i}/` 均为空目录，**无移动端 NSH 原图**。
3. **尝试离线自采深色桌面与移动 NSH 原图**:
   ```bash
   mkdir -p nsh/r215k && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx
   ```
   - `exit_code`: `1`（`488ms`）
   - `stderr`: `open("./SettingsShellDarkR215h.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
4. **测试 Zeron CLI `run_command`**:
   ```bash
   /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'
   ```
   - `exit_code`: `1`
   - `stderr`: `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`
5. **桌面端 `r215k` 4-Panel 四联图生成**:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215k_settings_dark_desktop_4panel.png" \
     "V29-R215K Settings Dark Desktop (FL 1920x1209 vs NSH 2560x1600)"
   ```
   - `exit_code`: `0`
   - `stdout`: `[COMPARE] V29-R215K Settings Dark Desktop (FL 1920x1209 vs NSH 2560x1600): MAE=18.09, Match(<=12)=54.0% -> /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215k_settings_dark_desktop_4panel.png`
6. **`3×4` 网格 Top 5 差异量化（Python Pillow，口径与 `compare_parity.py` 一致）**:
   - `exit_code`: `0`
   - `GLOBAL (1920×1209)`: `MAE=18.09`, `Match(<=12)=54.0%`
   - `TOP5_GRID_CELLS`:
     1. `cell(1,0)` `x[0:640] y[302:604]`: `MAE=31.97`, `Match(<=12)=43.2%`
     2. `cell(0,0)` `x[0:640] y[0:302]`: `MAE=30.62`, `Match(<=12)=40.6%`
     3. `cell(2,0)` `x[0:640] y[604:906]`: `MAE=25.29`, `Match(<=12)=47.3%`
     4. `cell(1,1)` `x[640:1280] y[302:604]`: `MAE=24.76`, `Match(<=12)=45.4%`
     5. `cell(2,2)` `x[1280:1920] y[604:906]`: `MAE=20.74`, `Match(<=12)=27.5%`

## 4. 原图与四联图指标汇总

| 端别 | Flutter 基线（固定记录） | NSH 原图 | 四联图输出路径 | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| 桌面端（参考对照：原生尺寸不同，脚本 LANCZOS 归一化） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209` RGBA, Dark) | `nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png` (`2560×1600` RGBA, Dark) | `nsh/migration/screenshots/group_settings_shell_real/compare/r215k_settings_dark_desktop_4panel.png` (`7740×1265`, `1,687,578` bytes) | `18.09` | `54.0%` |
| 移动端 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209` RGBA, Dark) / `settings-index.png` (`585×1209` RGBA, Dark) | **缺失**（`group_settings_shell_real/nsh/` 下无移动端原图；未跨组混比） | 未生成（待宿主机执行自采脚本） | — | — |

## 5. Top 5 差异（基于四联图 `r215k_settings_dark_desktop_4panel.png` 目视与 `3×4` 网格量化）

1. **左侧侧栏宽窄形态与主画布偏移（`cell(1,0)` `MAE=31.97` / `Match=43.2%`，`cell(0,0)` `MAE=30.62` / `Match=40.6%`）**：Flutter 基线为约 `60px` 窄图标轨 + 顶部 `p` 品牌徽标 + 底部头像；NSH 为带中文文本标签的宽胶囊侧栏，挤压并右移中部预览区与标题。
2. **顶栏工具按钮与标题位置（`cell(0,0)` 与右上区）**：NSH 右上渲染为高饱和绿色实心胶囊按钮组且多出「诊断中心」绿色按钮，与 Flutter 的低对比度细框操作条差异明显。
3. **中部预览舞台内容与占位差异（`cell(1,1)` `MAE=24.76` / `Match=45.4%`）**：Flutter 预览区包含细粒度虚线引导框、操作栏与芯片标签；NSH 为大面积暗灰方块与高饱和绿色按钮，4× 差异图呈明显亮洋红条带。
4. **右侧 Bento 卡片按钮高饱和填充（`cell(2,2)` `MAE=20.74` / `Match=27.5%`，全图最低 Match 单元格）**：Flutter 选中态为克制的深绿/低对比度描边胶囊；NSH 将多组按钮渲染为高饱和实心亮绿胶囊。
5. **原生分辨率不一致与移动端原图缺失**：桌面 NSH 原图 `2560×1600`（`16:10`）与 Flutter 基线 `1920×1209`（`~1.588:1`）并非严格同尺寸；且组内缺失移动端暗色/浅色 NSH 原图，无法产出真实移动端 4-Panel 对照。

## 6. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机或恢复 Zeron IPC/grant 后执行）**:
  1. 在宿主机运行既有零依赖自采测试 `SettingsShellDarkR215h.test.tsx`：
     `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx`
  2. 用新产出的桌面（`1920×1210`）与移动（`586×1210`）NSH 原图分别对照 `flutter_latest/ptilo/desktop/settings-appearance.png`（`1920×1209`）与 `flutter_latest/ptilo/mobile/settings-appearance.png`（`585×1209`）重跑 `compare_parity.py`。
  3. 修复窄侧栏宽度、预览舞台占位与 Bento 胶囊高饱和填充问题，达成同尺寸同主题 `Match(<=12) >= 95%` 后方可标为 `VERIFIED`。
- **修改边界**:
  - 仅新增：
    - `nsh/migration/screenshots/group_settings_shell_real/compare/r215k_settings_dark_desktop_4panel.png`
    - `nsh/migration/screenshots/group_settings_shell_real/nsh/r215k/`（空目录）
    - `nsh/migration/handoffs/20261230-r215k_hel-parity-settings-mobile2.md`
  - 未修改源码、`vendor/`、`.nsh/`、共享热点文件；未跨组混比；未执行 `git commit`。
