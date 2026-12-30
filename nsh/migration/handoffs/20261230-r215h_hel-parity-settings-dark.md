# Handoff: `V29-R215H-HEL-PARITY-SETTINGS-DARK` — 设置页暗色真实截图与 4-Panel 对照回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R215H-HEL-PARITY-SETTINGS-DARK】设置页暗色真实截图与 4-Panel 对照`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成组内原图与 Flutter 暗色基线精确尺寸核实、独立 R215H 暗色桌面/移动自采测试脚本编写、桌面端 4-Panel 四联图生成与分区量化差异分析；存在两项硬阻塞：① 沙盒阻断本地 dev server 回环绑定（`Operation not permitted (os error 1)`）且 Zeron CLI `ZERON_RUN_FILE` 缺失，无法实时采集 `1920×1210` 桌面与 `586×1210` 移动 NSH 原图；② 组内缺失移动端暗色 NSH 原图，且现有桌面 NSH 原图 `2560×1600` 与 FL 基线 `1920×1209` 尺寸不一致）

## 1. 环境与 Zeron CLI 状态

- **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Auth: signed in as 3090253564@qq.com (workspace org_01MARYKRPWRNV4Q64YQ4EPJXKH)`
  - `Engine: running (pid 695)`
  - `IPC: not listening on 127.0.0.1:27654`
- **关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。

## 2. 隔离自采 Harness（仅改截图组目录）

- 新增 `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR215h.tsx`：沿用组内零依赖 alias shim（`nsh-m3.shim.tsx`、`nsh-m3-icons.shim.ts`、`venire-ptilo-native.mock.ts`、`venire-state-nshm.mock.ts`），显式注入 `ThemeProvider appearance="dark"`、`appearance.themeMode="dark"`、`appearance.activeThemePresetId="ptiloSage"` 与 `initialSection="appearance"`。
- 新增 `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR215h.test.tsx`：目标输出隔离至 `nsh/r215h/`（不覆盖已有文件）
  - 桌面端：`width: 960, height: 605` @2× → 目标 `1920×1210`（对齐 FL `1920×1209`）→ `nsh/r215h/settings_shell_dark_desktop.png`
  - 移动端：`width: 293, height: 605` @2× → 目标 `586×1210`（对齐 FL `585×1209`）→ `nsh/r215h/settings_shell_dark_mobile.png`

## 3. 执行命令与退出码

1. **`/Users/glow/.local/zeron-cli/zeron status`**
   - `exit_code`: `0`（`Engine: running (pid 695)`，`IPC: not listening on 127.0.0.1:27654`）

2. **核实组内与 Flutter 暗色基线精确尺寸（Python Pillow）**
   - `exit_code`: `0`
   - 核实结果：
     - `flutter_latest/ptilo/desktop/settings-appearance.png`: `1920×1209` (RGBA)
     - `flutter_latest/ptilo/mobile/settings-appearance.png`: `585×1209` (RGBA)
     - `group_settings_shell_real/nsh/settings_shell_dark.png`: `2560×1600` (RGBA)
     - `group_settings_shell_real/nsh/settings_shell_light.png`: `2560×1600` (RGBA)
     - `group_settings_shell_real/nsh/r215/`: 空目录（无 `r215` 产出）

3. **直接运行 R215H 暗色自采脚本**:
   ```bash
   mkdir -p nsh/r215h && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx
   ```
   - `exit_code`: `1`（814ms）
   - `stderr`: `open("./SettingsShellDarkR215h.tsx"): cannot start a dev server: Operation not permitted (os error 1)`

4. **通过 Zeron CLI 尝试执行自采脚本**:
   ```bash
   /Users/glow/.local/zeron-cli/zeron tool call run_command --stdin
   ```
   - `exit_code`: `1`
   - `stderr`: `Error: could not read ZERON_RUN_FILE (/var/folders/_2/2ps_d1kj7x3b9bsdvxgyr5dw0000gn/T/zeron-mcp-grants-u501/zeron-mcp-grants-695-fe54750e-d87a-4194-8ce0-bf209bc060d9/41b7ab7b-4fb6-4079-8b54-764fda17ce59/run): No such file or directory (os error 2)`

5. **桌面端 4-Panel 四联图生成（组内现有暗色原图 vs Flutter 暗色基线）**:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_dark.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215h_settings_dark_desktop_4panel.png" \
     "R215H Settings Dark Desktop (NSH 2560x1600 vs FL 1920x1209)"
   ```
   - `exit_code`: `0`
   - `stdout`: `[COMPARE] R215H Settings Dark Desktop (NSH 2560x1600 vs FL 1920x1209): MAE=18.09, Match(<=12)=54.0% -> /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215h_settings_dark_desktop_4panel.png`

6. **分区像素差异量化脚本（Python Pillow）**
   - `exit_code`: `0`
   - 结果：
     - 左侧导航栏（`x: 0..18%`）：`MAE=25.92`, `Match(<=12)=54.9%`
     - 右侧 Bento 卡片区（`x: 58..100%, y: 10..95%`）：`MAE=18.12`, `Match(<=12)=52.8%`
     - 顶部栏（`y: 0..10%`）：`MAE=17.18`, `Match(<=12)=67.4%`
     - 中部预览舞台（`x: 18..58%, y: 10..95%`）：`MAE=16.73`, `Match(<=12)=48.7%`
     - 底部安全边距区（`y: 90..100%`）：`MAE=4.07`, `Match(<=12)=77.3%`

## 4. 原图与四联图指标汇总

| 端别 | Flutter 暗色基线（路径 / 精确尺寸） | NSH 暗色原图（路径 / 精确尺寸） | 四联图输出（路径 / 尺寸） | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| 桌面端（参考对照，尺寸差未重采） | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209` RGBA) | `group_settings_shell_real/nsh/settings_shell_dark.png` (`2560×1600` RGBA) | `group_settings_shell_real/compare/r215h_settings_dark_desktop_4panel.png` (`7740×1265` RGB) | `18.09` | `54.0%` |
| 移动端 | `flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209` RGBA) | **缺失**（`group_settings_shell_real/nsh/` 无移动端暗色原图；未跨组混比） | 未生成（待宿主机执行 `SettingsShellDarkR215h.test.tsx`） | — | — |

## 5. Top 5 差异（基于四联图视觉检视与分区量化实测）

1. **左侧导航栏宽窄形态与偏移（`x: 0..18%`：`MAE=25.92`, `Match=54.9%`，全图最大 MAE 区域）**：FL 桌面基线为约 `60px` 窄图标轨 + 顶部 `p` 品牌徽标 + 底部圆形头像；NSH 现有壳渲染带中文文本的宽胶囊侧栏，导致整块内容区右移并挤压画布比例。
2. **中部预览舞台内容与占位差异（`x: 18..58%, y: 10..95%`：`MAE=16.73`, `Match=48.7%`，全图最低 Match 区域）**：FL 含虚线引导框、`#Tags` / 操作栏与细粒度芯片；NSH 预览区为大面积暗灰方块与底部高饱和绿色按钮，且下方「动效等级」「桌面窗口标题栏」两张卡片胶囊高度与间距出现纵向偏移。
3. **右侧 Bento 卡片按钮填充与视觉层级过重（`x: 58..100%, y: 10..95%`：`MAE=18.12`, `Match=52.8%`）**：FL 使用克制的低饱和描边/深绿选中态胶囊；NSH 将多组按钮（「界面语言」「详情布局与工具区」「启用 Shift…」「性能模式」）渲染为高饱和实心亮绿胶囊，高光差异显著。
4. **顶部栏工具按钮与标题对齐偏差（`y: 0..10%`：`MAE=17.18`, `Match=67.4%`）**：FL 右上角为「定制布局 / 换形 / 引线 / 画布 / 列表」；NSH 缺「定制布局」并多出「诊断中心」绿色按钮，同时主标题随宽侧栏向右偏移。
5. **原图分辨率与移动端缺口**：桌面 NSH 现有原图 `2560×1600`（`16:10`）与 FL 基线 `1920×1209`（`~1.588:1`）并非严格同尺寸（已由 `compare_parity.py` LANCZOS 归一化留档）；组内缺失移动端暗色 NSH 原图（FL `585×1209`），暂无法给出真实移动端暗色指标。

## 6. 剩余步骤与修改边界

- **剩余步骤（需非沙盒宿主机或恢复 Zeron grant/IPC 后执行）**：
  1. 运行已就绪的 `SettingsShellDarkR215h.test.tsx`：
     `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellDarkR215h.test.tsx`
  2. 用新产出的 `nsh/r215h/settings_shell_dark_desktop.png`（`1920×1210`）与 `nsh/r215h/settings_shell_dark_mobile.png`（`586×1210`）分别对照 `flutter_latest/ptilo/desktop/settings-appearance.png`（`1920×1209`）与 `flutter_latest/ptilo/mobile/settings-appearance.png`（`585×1209`）重跑 `compare_parity.py`。
  3. 依据本回执 Top 5 差异修复桌面侧栏宽度、预览舞台占位与 Bento 胶囊高饱和填充问题，达成 `Match(<=12)>=95%` 后方可标为 `VERIFIED`。
- **修改边界**：
  - 仅新增/修改：
    - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR215h.tsx`
    - `nsh/migration/screenshots/group_settings_shell_real/SettingsShellDarkR215h.test.tsx`
    - `nsh/migration/screenshots/group_settings_shell_real/compare/r215h_settings_dark_desktop_4panel.png`
    - `nsh/migration/handoffs/20261230-r215h_hel-parity-settings-dark.md`
  - 未碰源码、`vendor/`、`.nsh/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`。
