# Handoff: `V29-R215-HEL-PARITY-SETTINGS-LIGHT` — 设置页浅色真实截图与 4-Panel 对照回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R215-HEL-PARITY-SETTINGS-LIGHT】设置页浅色真实截图与 4-Panel 对照`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成组内零依赖 shim 缺口修复、独立 R215 浅色桌面/移动自采测试脚本编写、原图尺寸核实与桌面/移动参考四联图生成；存在两项硬阻塞：① `flutter_latest/ptilo/{desktop,mobile}/` 缺失真实浅色同构基线；② macOS 沙盒阻断 `nsh-macos-host` WindowServer XPC 连接，且 `zeron status` 显示 IPC 未监听 `127.0.0.1:27654`）

## 1. 环境与 Zeron CLI 状态

- **`/Users/glow/.local/zeron-cli/zeron status`** → `exit_code=0`
  - `Data dir: /Users/glow/.zeron`
  - `Edge: https://edge.zeron.sh`
  - `Mode: synced`
  - `Engine: running (pid 695)`
  - **`IPC: not listening on 127.0.0.1:27654`**
- **关联目录**: `/Users/glow/Base/Code/Freya/Venire`、`/Users/glow/.local/zeron-cli`、`/Users/glow/.zeron` 均已获准关联。

## 2. 组内零依赖 shim 修复与隔离自采脚本（仅改截图组目录）

- **`nsh/migration/screenshots/group_settings_shell_real/nsh-m3.shim.tsx`**: 补齐缺失导出 `BottomSheet`（解除 `VenireWidgetInspector.tsx:11` `[MISSING_EXPORT]` 编译报错）。
- **`nsh/migration/screenshots/group_settings_shell_real/venire-state-nshm.mock.ts`** + **`nsh.json`**: 新增零依赖 `StateFacade` mock 并在 `nsh.json` 的 `resolve.alias` 注册 `"venire-state-nshm"`（解除 `SettingWidgets.tsx:4` / `widgetBoardBridge.ts:2` `[UNRESOLVED_IMPORT]` 编译报错）。
- **`SettingsShellLightR215.tsx` / `SettingsShellLightR215.test.tsx`**: 独立隔离的 R215 浅色自采 harness，初始即注入 `ThemeProvider appearance="light"` 与 `appearance.themeMode="light"`，目标尺寸对齐 FL 基线（桌面 `960×605` @2× → `1920×1210`；移动 `293×605` @2× → `586×1210`），输出至 `nsh/r215/`，不覆盖已有产物。

## 3. 执行命令与退出码

1. **初始离线自采（修复前）**:
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellRealParity.test.tsx
   ```
   - `exit_code`: `1`（376ms）— `[MISSING_EXPORT] "BottomSheet" is not exported by "nsh-m3.shim.tsx".`

2. **补齐 `BottomSheet` 后复跑**:
   - `exit_code`: `1`（483ms）— `[UNRESOLVED_IMPORT] Could not resolve 'venire-state-nshm'`

3. **补齐 `venire-state-nshm` 后运行独立 `SettingsShellLightR215.test.tsx`（无本地回环）**:
   ```bash
   mkdir -p nsh/r215 && CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellLightR215.test.tsx
   ```
   - `exit_code`: `1`（567ms）— 编译通过，运行期报错：`cannot start a dev server: Operation not permitted (os error 1)`

4. **允许本地回环后复跑 `SettingsShellLightR215.test.tsx`**:
   - `exit_code`: `1`（60s 超时）— `the host did not connect in 60 s: IORegisterForSystemPower failed / Connection Invalid error for service com.apple.hiservices-xpcservice.`

5. **桌面端 4-Panel 四联图生成**:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215_settings_light_desktop_4panel.png" \
     "R215 Settings Light Desktop (NSH 2560x1600) vs FL Dark (1920x1209, NO light baseline)"
   ```
   - `exit_code`: `0`
   - `stdout`: `MAE=131.75, Match(<=12)=22.4% -> .../compare/r215_settings_light_desktop_4panel.png`

6. **移动端参考 4-Panel 四联图生成**（因本组无移动端 NSH 浅色实图且无 FL 浅色基线，跨组引用 `group_page_settings` 暗色实图留档诊断）:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/mobile/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_page_settings/nsh/settings_appearance_mobile.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/r215_settings_appearance_mobile_ref_4panel.png" \
     "R215 Settings Mobile Ref (group_page_settings Dark 586x1210 vs FL Dark 585x1209, NO light baseline)"
   ```
   - `exit_code`: `0`
   - `stdout`: `MAE=32.87, Match(<=12)=36.5% -> .../compare/r215_settings_appearance_mobile_ref_4panel.png`

## 4. 精确尺寸与四联图指标

| 项 | FL 基线路径 / 尺寸 | NSH 实图路径 / 尺寸 | 输出四联图路径 / 尺寸 | MAE | Match(`<=12`) |
| --- | --- | --- | --- | ---: | ---: |
| 桌面端（浅色 NSH vs 深色 FL） | `flutter_latest/ptilo/desktop/settings-appearance.png` (`1920×1209` RGBA, Dark) | `group_settings_shell_real/nsh/settings_shell_light.png` (`2560×1600` RGBA, Light) | `group_settings_shell_real/compare/r215_settings_light_desktop_4panel.png` (`7740×1265` RGB, `1,580,125B`) | `131.75` | `22.4%` |
| 移动端（参考对照，均深色） | `flutter_latest/ptilo/mobile/settings-appearance.png` (`585×1209` RGBA, Dark) | `group_page_settings/nsh/settings_appearance_mobile.png` (`586×1210` RGBA, Dark) | `group_settings_shell_real/compare/r215_settings_appearance_mobile_ref_4panel.png` (`2400×1265` RGB, `944,491B`) | `32.87` | `36.5%` |

- 组内既有文件核验：`nsh/settings_shell_dark.png`（`2560×1600` RGBA，`524,358B`）、`compare/settings_appearance_dark_4panel.png` / `settings_appearance_light_4panel.png` / `settings_dark_4panel.png` / `settings_light_4panel.png`（均为 `7740×1265` RGB）均保留未覆盖。

## 5. Top 5 差异（基于原图与两张 R215 四联图实测）

1. **缺失真实 Flutter 浅色基线（主题极性反转）**：`flutter_latest/ptilo/desktop/` 下 20 张与 `mobile/` 下 21 张 `settings-*.png` 均为深色 `ptiloSage`，桌面端浅色 NSH（`#F8FAF1` 背景）对照深色 FL（`#11140E` 背景）导致全局亮度反转，`MAE=131.75`、`Match(<=12)=22.4%`。
2. **`nsh-m3.shim.tsx` 动态切换浅色时卡片停留在深色**：现有 `settings_shell_light.png` 背景与预览框内底色已切浅，但左侧导航胶囊、右侧 6 张 Bento 卡片、右上「画布/列表」按钮仍为深色（`#1E221A` / `#282C24`），卡片内深色标题在深底上几乎不可读（`style` 静态求值 `resolveRole(...)` 所致）。
3. **桌面侧栏形态与宽度偏差**：FL 桌面基线为约 `60px` 窄图标轨 + `p` 品牌徽标；NSH 壳渲染带中文文字的宽胶囊侧栏，导致主画布整体右移、宽高比例失调。
4. **预览舞台、引线与移动端模块顺序差异**：桌面 FL 预览区含虚线框、`#Tags`/操作按钮与细粒度芯片，右上为「定制布局 / 换形 / 引线 / 画布 / 列表」，NSH 右上多出「诊断中心」且缺「定制布局」；移动端参考对照中，NSH 缺顶栏模式切换条与 `1–6` 编号引线徽标，且「动效等级」「桌面窗口标题栏」排在「界面语言」「详情布局与工具区」之前，导致大面积纵向位移（`MAE=32.87`）。
5. **原图尺寸与 DPR 不一致**：桌面 NSH `2560×1600` vs FL `1920×1209`（由 `compare_parity.py` LANCZOS 缩放留档）；移动端参考图差 1px（`586×1210` vs `585×1209`）。

## 6. 剩余步骤与边界核对

- **剩余步骤（需调度者/宿主机）**:
  1. 在 `flutter_latest/ptilo/{desktop,mobile}/` 补采同尺寸真实 Flutter **浅色** `settings-appearance.png` 基线；
  2. 在非沙盒宿主机（或恢复 Zeron IPC `127.0.0.1:27654` 后）运行已就绪的 `SettingsShellLightR215.test.tsx`，产出 `nsh/r215/settings_shell_light_desktop.png`（`1920×1210`）与 `nsh/r215/settings_shell_light_mobile.png`（`586×1210`），再与真实浅色 FL 基线重跑 `compare_parity.py`；
  3. 缺同构浅色基线与宿主机实采证据，**不得标为 `VERIFIED`**。
- **修改边界**: 仅修改 `nsh/migration/screenshots/group_settings_shell_real/`（补齐 `nsh-m3.shim.tsx` 的 `BottomSheet`、新增 `venire-state-nshm.mock.ts`、`nsh.json` alias、新增 `SettingsShellLightR215.{tsx,test.tsx}` 及 `compare/r215_*.png`）与本回执 `nsh/migration/handoffs/20261230-r215_hel-parity-settings-light.md`；未碰任何源码、`vendor/`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`；未执行 `git commit`。
