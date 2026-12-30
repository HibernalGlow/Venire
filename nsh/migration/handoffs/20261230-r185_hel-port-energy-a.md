# R185 Energy 核心状态与主题 1:1 移植回执

- **任务编号**: `V29-R185-HEL-PORT-ENERGY-A`
- **新建文件**: `nsh/packages/venire-ui/src/components/energy/energy_core_parity.ts`（578 行，<= 580）
- **未触碰**: `vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 1:1 导出符号（源自 5 个 Dart 真源）

1. `venire_energy_state.dart`: `VenireEnergyState`、`VenireEnergyMode`、`VenireEnergyScene`、`VenireEnergyEvent`（含 `defaultScene` 完整映射）
2. `venire_energy_shader_bridge.dart`: `VenireEnergyShaderBridge`（`I`、`sweepAsset`、`dockPillAsset`、`dockAuraAsset`、`isWarmedUp`、`warmUp`、`programFor`、`hasShaderFor`、`sweepProgram`、`dockPillProgram`、`dockAuraProgram`、`registerLoader`、`registerProgram`）、`EnergyFragmentProgram`、`EnergyFragmentShader`、`createEnergyFragmentProgram`
3. `venire_energy_motion.dart`: `Cubic`（二分求根 `transform`）、`VenireEnergyMotion`、`VenireEnergyButton`（`computeState`）、`VenireEnergyProgressBar`（`computeLayout`）、`VenireEnergySweepPainter`（11 浮点 uniform 打包 `buildUniforms` + `shouldRepaint`）、`DEFAULT_ENERGY_ACCENT_FAMILY`
4. `venire_energy_theme.dart`: `VenireEnergyTheme`（`dark`、`light`、`fromSeed`、`buildThemeData`、`copyWith`、`lerp`）、`VenireEnergyContextX`（`venireEnergy`、`isVenireEnergyTheme`）
5. `venire_energy_theme_pack.dart`: `EnergyThemePack`（`packId = "venire_energy"`、`id`、`displayName`、`description`、`buildTheme` 完整中性墨色/光学焦点色板与 AMOLED 黑底支持）、`VenireThemePack`、`EnergyThemeData`、`EnergyColorScheme`

## 静态与验证结果

- `/Users/glow/.local/zeron-cli/zeron status` -> exit `0`（Engine running pid 695, synced）
- `wc -l nsh/packages/venire-ui/src/components/energy/energy_core_parity.ts` -> `578` 行（exit `0`）
- `grep -nE "numberOfLines|accessibilityRole|errorContainer"` -> `NO_BANNED_TOKENS`（exit `0`）
- `/opt/homebrew/bin/bun -e '...'`（导入并断言全部导出符号真实行为，含 `Cubic.transform(0.5)=1.0284`、`lerp` 中点 `#808080`、AMOLED `#000000`、`VenireEnergySweepPainter.buildUniforms` 16-float 缓冲、进度条 `settled=true`）-> `ALL_ENERGY_CORE_PARITY_ASSERTIONS_PASSED`（exit `0`）
- 说明：`tsc`/`nsh` 不在 PATH；已用 `bun` 完成真实执行校验，零 Rust 编译触发。
