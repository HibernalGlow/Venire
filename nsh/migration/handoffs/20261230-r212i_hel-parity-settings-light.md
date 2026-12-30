# Handoff: `V29-R212I-HEL-PARITY-SETTINGS-LIGHT` — Settings 浅色 4-Panel 对照回执

- **Date**: `2026-12-30`
- **Task**: `【V29-R212I-HEL-PARITY-SETTINGS-LIGHT】补齐 Settings 浅色 4-Panel 对照（group_settings_shell_real）`
- **Status**: `PARTIAL / NOT VERIFIED`（已完成现有浅色实图诊断、生成 `compare/settings_light_4panel.png` 并记录精确基线与差异；存在两项硬阻塞：① `flutter_latest/ptilo/desktop/` 下缺失真实浅色同构基线；② macOS 沙盒阻断 `nsh-macos-host` WindowServer XPC 连接，且本轮 `zeron status` 显示 IPC 未监听 `127.0.0.1:27654`）

## 1. 环境与工具核验

- **Zeron CLI**: `/Users/glow/.local/zeron-cli/zeron status` → `exit_code=0`
  - `Mode: synced`, `Engine: running (pid 695)`, **`IPC: not listening on 127.0.0.1:27654`**
- **零依赖 shim 核验**: `nsh/migration/screenshots/group_settings_shell_real/nsh.json` 使用 `resolve.alias` 零依赖 shim（`venire-ptilo-native`、`nsh-m3`、`nsh-m3/icons/rounded`），未写入 `dependencies: {"nsh-m3": ...}`。

## 2. 执行命令与退出码

1. **离线复跑（默认无本地回环）**:
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellRealParity.test.tsx
   ```
   - `Cwd`: `/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real`
   - `exit_code`: **`1`**
   - `stderr`: `open("./SettingsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`

2. **离线复跑（允许本地回环端口后）**:
   ```bash
   CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellRealParity.test.tsx
   ```
   - `exit_code`: **`1`**（60s 超时）
   - `stderr`:
     - `open("./SettingsShellRealParity.tsx"): the host did not connect in 60 s:`
     - `IORegisterForSystemPower failed`
     - `Connection Invalid error for service com.apple.hiservices-xpcservice.`

3. **4-Panel 四联图生成**:
   ```bash
   uv run --no-project --with pillow python /Users/glow/Base/Code/Freya/Venire/nsh/migration/tools/compare_parity.py \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png" \
     "/Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/settings_light_4panel.png" \
     "Settings Light (NSH 2560x1600) vs FL settings-appearance.png (Dark 1920x1209, NO light baseline)"
   ```
   - `exit_code`: **`0`**
   - `stdout`: `[COMPARE] Settings Light (NSH 2560x1600) vs FL settings-appearance.png (Dark 1920x1209, NO light baseline): MAE=131.75, Match(<=12)=22.4% -> /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real/compare/settings_light_4panel.png`

## 3. 原图、四联图与精确基线指标

- **Flutter 基线路径**: `nsh/migration/screenshots/flutter_latest/ptilo/desktop/settings-appearance.png`
  - **精确尺寸与模式**: **`1920×1209` RGBA**（**Dark** `ptiloSage` 主题；经检索 `flutter_latest/ptilo/desktop/` 下 20 张 `settings-*.png` 均为深色，**无真实浅色同构基线**）
- **NSH 实图路径**: `nsh/migration/screenshots/group_settings_shell_real/nsh/settings_shell_light.png`
  - **精确尺寸与模式**: **`2560×1600` RGBA**（`1280×800` @2× DPR，现有已采产物；与 FL 基线存在跨尺寸及跨主题差异，`compare_parity.py` 内部按 FL 尺寸 LANCZOS 缩放后留档，**不得作为同构 VERIFIED 依据**）
- **四联图输出路径**: `nsh/migration/screenshots/group_settings_shell_real/compare/settings_light_4panel.png`
- **指标（仅留档诊断）**: **`MAE = 131.75` | `Match(<=12) = 22.4%`**

## 4. Top 5 差异（基于原图与 `settings_light_4panel.png` 实测）

1. **主题极性错配（无浅色 Flutter 基线）**：FL `settings-appearance.png` 为深色 `ptiloSage`（`#11140E` 背景），而 NSH 为浅色背景（`#F8FAF1`），导致全局基准亮度反转，MAE 高达 `131.75`。
2. **`nsh-m3.shim.tsx` 浅色切换失真（卡片与侧栏停留在深色）**：实图可见 NSH 背景与内层预览框已变浅，但左侧全部导航项、右侧全部 Bento 分组卡、右上 `画布/列表` 切换键仍为深色（`#1E221A` / `#282C24`）；根因是 `currentIsDark` 虽为 `signal(true)`，但 shim 组件内 `style={{ backgroundColor: resolveRole(...) }}` 在挂载时静态求值，切换主题未触发卡片背景响应式更新。
3. **侧栏形态与宽度偏差**：FL 桌面基线为约 `60px` 窄图标轨 + 左侧 `p` 品牌栏；NSH 壳渲染带中文文字的宽胶囊侧栏（约 `150px`），导致右侧主画布整体右移、比例失调。
4. **跨尺寸差异（`1920×1209` vs `2560×1600`）**：两者宽高比不同（`1.588` vs `1.600`）且像素尺寸不一致，四联图经 `LANCZOS` 缩放仅作差异定位，不能视为严格同尺寸验收。
5. **详情预览舞台与右侧卡片内部结构差异**：FL 预览舞台具备虚线高亮框、编号引线、`#Tags`/操作按钮与 `评论/标签/画师/推荐` 等细粒度芯片；NSH 预览区较为空旷，且右上多出「诊断中心」按钮、缺失「定制布局」按钮，按钮配色在浅色切换后文字与深色底对比度极低。

## 5. 剩余阻塞与边界核对

- **剩余步骤（需调度者/宿主机）**:
  1. 在 `flutter_latest/ptilo/desktop/` 补采同尺寸（建议统一 `1920×1209` 或 `2560×1600`）的真实 Flutter **浅色** `settings-appearance.png` 基线；
  2. 在非沙盒宿主机环境（或启用 Zeron IPC 后）修复 `group_settings_shell_real/nsh-m3.shim.tsx` 的响应式主题色绑定，并将 `SettingsShellRealParity.test.tsx` 视口与 FL 浅色基线精确对齐后重采重比。
- **修改边界**: 仅新增 `nsh/migration/screenshots/group_settings_shell_real/compare/settings_light_4panel.png` 与本回执 `nsh/migration/handoffs/20261230-r212i_hel-parity-settings-light.md`；未碰任何源码、`vendor/`、`.nsh/`、`done_queue.jsonl`、`nsh/theme.json`、`venire-ui/src/index.ts`、`ledger/`；未执行 `git commit`。
