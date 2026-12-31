# Handoff: `[V29-R237R-HEL-NSH-37]` NSH-37 主题桥梁对比度修复与 EnergyUI/动态色增量实测

- **Task**: `V29-R237R-HEL-NSH-37`（`NSH-37`，ordinal `37000`，dependencies `[]`）
- **From**: `group-dynamic-color` (`gemini-nsh-dispatch`)
- **To**: `coordinator`
- **Status**: `PARTIAL_VERIFIED`（已修复 `expressive_theme.tsx` 静态回退 `m3-on-primary` WCAG 对比度缺陷，`DynamicColorMatrix` + `VenireThemeTokens` + `Nsh35IntegrationContracts` 17/17 实测通过，完成 R237R 隔离目录 8 张真实 NSH 截图与 2 组同尺寸同主题四联图；因 `flutter_latest/` 缺失 Energy 深/浅、浅色 `ptiloSage`、非绿 `system` 与 `amoledBlack` 的 1920×1209 / 585×1209 同尺寸基线，按规范**不得标为 `VERIFIED`**）
- **Commit**: 未执行 `git commit`

## 1. 源码变更（仅独立主题桥梁文件）

- 修改 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`：
  - **根因**：`buildStaticFallbackCssVars()` 原先硬编码 `"m3-on-primary": pick("onPrimary", appearance === "dark" ? "#111318" : "#FFFFFF")`，导致 `DynamicColorMatrix.test.tsx:305:63` 实测报错 `expected 3.833675918369316 to be greater than or equal to 4.5`（如 `#5D7A44` vs `#111318` 仅 `3.83:1`、`#4F6D7A` `3.36:1`、`#B3261E` `2.84:1`、`#3E5BA9` `2.90:1`、`#7B5EA7` `3.54:1`、`#3186FF` 浅色 `3.51:1`、`#C87A19` 浅色 `3.36:1`）。
  - **修复**：新增 `channelToLinear`、`relativeLuminance`、`contrastRatio`、`pickAccessibleOnColor`，在未显式覆写 `onPrimary` 时自动按 WCAG 2.1 对比度在 `#FFFFFF` 与 `#111318` 间取较高者（如 `#5D7A44` → `#FFFFFF` `4.85:1`、`#3186FF` → `#111318` `5.30:1`）。
- **未触碰边界**：未修改 `nsh/theme.json`、`nsh/workbench/App.tsx`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/` 及历史 `parity_r219f/` 产物。

## 2. 命令与退出码（`glow-air`，Zeron MCP `run_command`）

1. `/Users/glow/.local/zeron-cli/zeron status` → `exit_code: 0`（`Mode: synced`, `Engine: running (pid 695)`）。
2. 修复前：
   `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DynamicColorMatrix.test.tsx VenireThemeTokens.test.tsx Nsh35IntegrationContracts.test.tsx`
   → `exitCode: 1`（`16 passed, 1 failed`；失败项：`DynamicColorMatrix.test.tsx:305:63`）。
3. 修复后：同上命令
   → **`exitCode: 0`**（`durationMs: 32879`，**`17 tests: 17 passed, 0 failed (11.8s)`**）。
4. 回归测试：
   `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsStagePreviewShowcase.test.tsx ExpressiveShowcase.test.tsx`
   → `exitCode: 1`（`18 passed, 1 failed`，`durationMs: 129539`）：`SettingsStagePreviewShowcase.test.tsx` **8/8 通过**；`ExpressiveShowcase.test.tsx` 仅 `desktop dark/light & interactions` 因等待 `.describe.lock` 并发锁超出 30s 单测阈值。
5. 隔离目录 R237R 截图测试（cwd: `nsh/migration/screenshots/group_dynamic_color/parity_r237r`）：
   `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline DynamicColorParityR237R.test.tsx`
   → **`exitCode: 0`**（`durationMs: 15628`，**`1 test: 1 passed, 0 failed (15.5s)`**）。
6. 四联图生成：沙箱无 `uv`，使用自带 Pillow 的托管 `python3` 运行 `nsh/migration/tools/compare_parity.py` → **`exit_code: 0`**。

## 3. 原图、四联图路径与量化对比

### 3.1 与真实 Flutter 基线同尺寸同主题四联图

| 组别 | Flutter 基线 | NSH 原图（`parity_r237r/nsh/`） | 四联图（`parity_r237r/compare/`） | MAE | Match(<=12) | 判定 |
| --- | --- | --- | --- | ---: | ---: | --- |
| 暗色桌面 (`ptiloSage`, 1920×1209) | `flutter_latest/ptilo/desktop/settings-theme.png` (`1920×1209`) | `ptiloSage_dark_desktop_1920x1209.png` (`1920×1210`) | `ptiloSage_dark_desktop_1920x1209_4panel.png` | `25.10` | `40.0%` | `PARTIAL`（探针 swatch 布局 vs 全量主题设置页） |
| 暗色移动 (`ptiloSage`, 585×1209) | `flutter_latest/ptilo/mobile/settings-theme.png` (`585×1209`) | `ptiloSage_dark_mobile_585x1209.png` (`586×1210`) | `ptiloSage_dark_mobile_585x1209_4panel.png` | `39.21` | `46.1%` | `PARTIAL`（探针 swatch 布局 vs 全量主题设置页） |

### 3.2 其余已采集 NSH 原图（`flutter_latest/` 缺同尺寸同主题基线，未跨尺寸混比）

- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/system_blue_dark_desktop_1920x1209.png` (`1920×1210`)
- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/amoled_dark_desktop_1920x1209.png` (`1920×1210`)
- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/energy_dark_desktop_1920x1209.png` (`1920×1210`)
- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/energy_light_desktop_1920x1209.png` (`1920×1210`)
- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/energy_dark_mobile_585x1209.png` (`586×1210`)
- `nsh/migration/screenshots/group_dynamic_color/parity_r237r/nsh/energy_light_mobile_585x1209.png` (`586×1210`)

### 3.3 状态间量化差异

- `energy_dark vs energy_light (desktop)`: `MAE=200.55, Match(<=12)=0.2%`
- `energy_dark vs energy_light (mobile)`: `MAE=186.56, Match(<=12)=0.5%`
- `ptiloSage_dark vs energy_dark (desktop)`: `MAE=2.28, Match(<=12)=95.0%`
- `ptiloSage_dark vs systemBlue_dark (desktop)`: `MAE=2.30, Match(<=12)=95.1%`
- `ptiloSage_dark vs amoled_dark (desktop)`: `MAE=2.21, Match(<=12)=95.2%`
  *(注：`parity_r237r` 沿用零依赖 `nsh-m3.shim.tsx` 静态暗/亮色表，seed 动态色阶重算已在挂载真 `nsh-m3@0.3.3` 的 17/17 单测中验证。)*

## 4. 阻塞与剩余步骤

1. 在无并发 `.describe.lock` 竞争时单独复跑 `ExpressiveShowcase.test.tsx`。
2. 补采真实 Flutter 桌面 `1920×1209` 与移动 `585×1209` 的 `energy` 深/浅、`ptiloSage` 浅色、`system` 非绿强调色及 `amoledBlack` 基线。
3. 若需追平 `settings-theme.png` `>=95%` 门禁，改用真实 `PtiloSettings` 主题页组件（而非 swatch 矩阵探针）进行同布局四联图对照。
