# Handoff: `V29-R215I-HEL-PARITY-SETTINGS-LIGHT2` — 设置页浅色二轮真实截图与 4-Panel 对照回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R215I-HEL-PARITY-SETTINGS-LIGHT2】设置页浅色二轮真实截图与 4-Panel 对照`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成组内原图与 Flutter 基线精确尺寸核实、桌面端 `r215i` 4-Panel 四联图生成与分区像素量化；存在两项硬阻塞：① 沙盒阻断本地 dev server 回环绑定且 Zeron CLI 缺失 `ZERON_RUN_FILE` / IPC 未监听 `127.0.0.1:27654`，无法实时采集桌面 `1920×1210` 与移动 `586×1210` NSH 浅色新图；② `flutter_latest/ptilo/{desktop,mobile}/` 仍缺失真实 Flutter **浅色** `settings-appearance.png` 基线，严禁标为 `VERIFIED`）

## 1. 环境与 Zeron CLI 状态

- **关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。
- **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - **`IPC: not listening on 127.0.0.1:27654`**

## 2. 执行命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`**
   - `exit_code`: `0`
2. **核实 Flutter 与 NSH 原图精确尺寸（`uv run --no-project --with pillow python`）**
   - `exit_code`: `0`
   - 结果：
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png`: `1920×1209`, `RGBA`, `331,674` bytes（深色 `ptiloSage`）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png`: `585×1209`, `RGBA`, `173,638` bytes（深色 `ptiloSage`）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png`: `2560×1600`, `RGBA`, `418,068` bytes（浅色 NSH，上一轮留存）
     - `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png`: `2560×1600`, `RGBA`, `524,358` bytes（深色 NSH）
     - `flutter_latest/ptilo/{desktop,mobile}/`: 无 `settings-*light*` 文件；`group_settings_shell_real/nsh/` 下无移动端浅色 NSH 原图。
3. **尝试离线自采浅色桌面与移动 NSH 原图**:
   ```bash
   mkdir -p nsh/r215i && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR215.test.tsx
   ```
   - `exit_code`: `1`（`916ms`）
   - `stderr`: `open("./SettingsShellLightR215.tsx"): cannot start a dev server: Operation not permitted (os error 1)`
4. **测试 Zeron CLI `run_command`**:
   ```bash
   /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin <<< '{"command":"echo zeron_ok"}'
   ```
   - `exit_code`: `1`
   - `stderr`: `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`
5. **桌面端 `r215i` 4-Panel 四联图生成**:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215i_settings_light_desktop_4panel.png" \
     "R215I Settings Light Desktop (NSH 2560x1600 Light vs FL 1920x1209 Dark, NO light baseline)"
   ```
   - `exit_code`: `0`
   - `stdout`: `[COMPARE] R215I Settings Light Desktop (NSH 2560x1600 Light vs FL 1920x1209 Dark, NO light baseline): MAE=131.75, Match(<=12)=22.4% -> /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215i_settings_light_desktop_4panel.png`
6. **分区像素差异量化脚本（Python Pillow + NumPy）**:
   - `exit_code`: `0`
   - 归一化至 `1920×1209` 后全局与各区域实测：
     - `GLOBAL (1920×1209)`: `MAE=131.75`, `Match(<=12)=22.4%`
     - `Bottom blank area (y:55..100%, x:18..100%)`: `MAE=205.51`, `Match(<=12)=2.7%`
     - `Top bar (y:0..10%)`: `MAE=152.54`, `Match(<=12)=9.0%`
     - `Center preview stage (x:18..58%, y:10..95%)`: `MAE=145.58`, `Match(<=12)=15.2%`
     - `Right Bento cards (x:58..100%, y:10..95%)`: `MAE=117.30`, `Match(<=12)=27.8%`
     - `Left sidebar (x:0..18%)`: `MAE=97.86`, `Match(<=12)=40.3%`

## 3. 原图与四联图指标汇总

| 端别 | Flutter 基线路径 / 精确尺寸 | NSH 原图路径 / 精确尺寸 | 四联图输出路径 | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| 桌面端（参考对照：浅色 NSH vs 深色 FL） | `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209` RGBA, Dark) | `nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png` (`2560×1600` RGBA, Light) | `nsh/migration/screenshots/group_settings_shell_real/compare/r215i_settings_light_desktop_4panel.png` | `131.75` | `22.4%` |
| 移动端 | `nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209` RGBA, Dark) | **缺失**（`group_settings_shell_real/nsh/` 无移动端浅色 NSH 原图，本轮严格不跨组混比） | 未生成 | — | — |

## 4. Top 5 差异（基于四联图视觉检视与分区量化实测）

1. **缺失真实 Flutter 浅色基线（全局极性反转）**：`flutter_latest/ptilo/{desktop,mobile}/` 下所有 `settings-*.png` 均为深色 `ptiloSage`，浅色 NSH 背景与深色 FL 基线反转导致下半区空白区 `MAE=205.51`（`Match=2.7%`），拉低全局至 `MAE=131.75` / `Match=22.4%`。
2. **NSH 浅色主题下卡片与控件残留深色底**：实看 `r215i` 四联图，NSH 面板中仅外层背景和预览框内底色切为浅色，左侧导航胶囊、右侧 6 张 Bento 卡片及右上按钮仍为深炭灰底色，主题极性未统一（`Right Bento cards`：`MAE=117.30` / `Match=27.8%`）。
3. **顶栏操作按钮与布局偏移**：FL 顶栏右侧为低对比度细框操作条，NSH 为高饱和绿色实心胶囊按钮组且标题随宽侧栏向右偏移（`Top bar`：`MAE=152.54` / `Match=9.0%`）。
4. **桌面侧栏宽窄形态差异**：FL 为约 `60px` 窄图标轨 + 底部圆形头像；NSH 渲染带中文文字标签的宽胶囊侧栏，挤压并右移主画布（`Left sidebar`：`MAE=97.86` / `Match=40.3%`）。
5. **中部预览舞台与原图尺寸不一致**：FL 预览舞台含细粒度虚线框、标签与操作区，NSH 预览区为大块浅灰框配深色底槽与亮绿胶囊（`Center preview stage`：`MAE=145.58` / `Match=15.2%`）；同时桌面 NSH 原图 `2560×1600`（`16:10`）与 FL `1920×1209` 并非严格同尺寸，且缺失移动端浅色原图。

## 5. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机或恢复 Zeron IPC/grant 后执行）**:
  1. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采真实 Flutter **浅色** `settings-appearance.png` 基线（桌面 `1920×1209`、移动 `585×1209`）。
  2. 在非沙盒宿主机运行既有 `SettingsShellLightR215.test.tsx`，产出 `nsh/r215/settings_shell_light_desktop.png`（`1920×1210`）与 `nsh/r215/settings_shell_light_mobile.png`（`586×1210`），再与真实浅色 FL 基线重跑 `compare_parity.py`。
  3. 修复 `nsh-m3.shim.tsx` 静态求值导致的浅色卡片残留深色问题，待同尺寸同主题 `Match(<=12)>=95%` 后再标 `VERIFIED`。
- **修改边界**:
  - 仅新增：
    - `nsh/migration/screenshots/group_settings_shell_real/compare/r215i_settings_light_desktop_4panel.png`
    - `nsh/migration/screenshots/group_settings_shell_real/nsh/r215i/`（空目录）
    - `nsh/migration/handoffs/20261230-r215i_hel-parity-settings-light2.md`
  - 未修改源码、`vendor/`、`.nsh/`、共享热点文件；未跨组混比移动端；未执行 `git commit`。
