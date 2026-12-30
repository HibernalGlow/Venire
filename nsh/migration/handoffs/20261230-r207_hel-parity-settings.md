# V29-R207-HEL-PARITY-SETTINGS 回执

- **状态**: COMPLETED（代码精修 + 4-Panel 对比完成；真截图复跑因沙盒禁启 dev server 交付宿主机命令）
- **改动文件**: `nsh/packages/venire-ui/src/components/settings/PtiloSettingsDynamicStages.tsx`（528 行，0 硬编码 hex，0 禁用 API）
- **未触碰**: `PtiloSettingsPage.tsx`、`ptilo_settings_page_visuals.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`done_queue.jsonl`

## 4-Panel 与 MAE/Match 基线复测（`compare_parity.py`）
- `settings-appearance.png` (Dark) vs `group_settings_shell_real/nsh/settings_shell_dark.png`:
  - **MAE = 18.09 | Match(<=12) = 54.0%**
  - 产物: `nsh/migration/screenshots/group_settings_shell_real/compare/settings_appearance_dark_4panel.png`
- `settings-appearance.png` (Dark) vs `group_settings_shell_real/nsh/settings_shell_light.png`（无浅色 Flutter 基线，仅留档）:
  - **MAE = 131.75 | Match(<=12) = 22.4%**
  - 产物: `nsh/migration/screenshots/group_settings_shell_real/compare/settings_appearance_light_4panel.png`

## Top 差异与诊断
1. **侧栏宽度偏移**（主因）: Flutter 桌面基线为窄图标轨（~60px），NSH 壳渲染带文字宽侧栏（~150px），导致右区整体右移；属 `PtiloSettingsPage.tsx` 范畴，本轮不改。
2. **浅色模式 Shim 失真**（留档）: `group_settings_shell_real/nsh-m3.shim.tsx` 的 `currentIsDark` 未随 `toggle-theme` 同步更新，造成浅色背景 + 深色卡片。
3. **动态舞台卡片对比度与层级**: 预览卡与右侧分组卡缺语义描边、AMOLED 纯黑表面区分与分组间距校准；校验错误文案原用 `tertiary` 语义不准确。

## 本轮精修（仅 `PtiloSettingsDynamicStages.tsx`）
- **语义色**: 自定义种子色校验报错改用 `c().error`（未用禁用 token `errorContainer`）；预览舞台与分组卡统一动态 `outlineVariant` / `primary` alpha 语义描边。
- **卡片圆角/间距**: `PtiloSettingsThemeLiveStage` 与 `PtiloSettingsAiTranslateLiveStage` 左侧主舞台 `radius` `20->22`、右侧分组卡 `18->20`、内边距 `12->14`、卡片间距 `rowGap 10->12`、内层预览区 `radius 14->16`、色板圆点 `28->30`。
- **暗色/AMOLED 对比度**: 主题预览舞台按 `amoledBlack` 切换 `surface` / `surfaceContainerLow` 表面层，提升暗色下 `outlineVariant` 描边 alpha（`0.55`/`0.58`）与说明文案字号（`11->11.5`）。

## 静态检查与宿主机复跑
- 静态检查: `PtiloSettingsDynamicStages.tsx` 528 行，硬编码 hex = 0，禁用 API（`numberOfLines`/`accessibilityRole`/`errorContainer`/`outline`/`key`）= 0。
- 沙盒测试阻断: `open("./SettingsShellRealParity.tsx"): cannot start a dev server: Operation not permitted (os error 1)`。
- 宿主机复跑命令:
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/migration/screenshots/group_settings_shell_real && \
CARGO_TARGET_DIR=/Volumes/BOX/rossi-target /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline SettingsShellRealParity.test.tsx
```
