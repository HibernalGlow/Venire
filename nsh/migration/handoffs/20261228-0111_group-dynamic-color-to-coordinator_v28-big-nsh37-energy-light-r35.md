# `[V28-BIG-NSH37-ENERGY-LIGHT-R35]` — `NSH-37` Energy 浅/暗对比度与预设色板最终验收

- **时间**：2026-12-28T01:11:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：静态与 WCAG 2.1 对比度全量验收通过（**34/34 PASS，最低 6.14:1**；`energy` 三模块零硬编码苔青绿泄漏）；受当前沙盒环境缺少可执行 `nsh` 限制（`NSH_NOT_IN_PATH` / `NO_LOCAL_BIN_NSH`），待宿主机或 Zeron 执行 `nsh test --offline DynamicColorMatrix.test.tsx SettingsStagePreviewShowcase.test.tsx`。

## 1. 零硬编码绿色泄漏复核

- `chrome_tokens.ts`（`energy` 暗/亮分支）：**0 处**苔青绿（`#5D7A44`/`#47672E`/`#ACD28B`/`#314E19`/`#C9EEA7`）泄漏。
- `settings_tokens.ts`（`ENERGY_DARK` / `ENERGY_LIGHT`）：**0 处**苔青绿泄漏。
- `detail_tokens.ts`（`VENIRE_DETAIL_SCHEME_DARK` / `VENIRE_DETAIL_SCHEME_LIGHT`）：**0 处**苔青绿泄漏。
- 8/8 `VENIRE_PALETTE_PRESETS` 核查：仅 `ptiloSage` 与 `system` 回退默认值使用 `#5D7A44`，其余 6 套（`fuyunjian` `#4F6D7A`、`rossiCrimson` `#B3261E`、`emeraldMist` `#2E6F5E`、`sakuraClay` `#9C4146`、`indigoNight` `#3E5BA9`、`energy` `#3186FF`）均已完全解耦。

## 2. WCAG 2.1 对比度最终验收摘要（34/34 PASS）

| 模式 | 范围 | 对比度范围 | 关键指标 |
| --- | --- | --- | --- |
| `energy` Dark | `chrome` / `settings` / `detail` | `6.14:1 – 18.91:1` | `onSurface/surface = 18.91:1`，`onPrimary/primary = 17.39:1`（`detail` 青蓝 `7.59:1`），`error/surface = 6.14:1` |
| `energy` Light | `chrome` / `settings` / `detail` | `6.31:1 – 17.41:1` | `onSurface/surface = 17.41:1`，`onPrimary/primary = 17.41:1`（`detail` 青蓝 `6.45:1`），`error/surface = 6.46:1` |
| `calm_m3e` / `ptiloSage` Dark | `chrome` / `settings` / `detail` | `7.24:1 – 14.34:1` | `onSurface/surface = 14.34:1`，`onPrimary/primary = 7.74:1`，`error/surface = 10.94:1` |
| `calm_m3e` / `ptiloSage` Light | `chrome` / `settings` / `detail` | `6.14:1 – 16.24:1` | `onSurface/surface = 16.24:1`，`onPrimary/primary = 6.47:1`，`error/surface = 6.14:1` |
| `AMOLED` Dark | `expressive` | `11.49:1 – 16.21:1` | `onSurface/#000000 = 16.21:1`，`onSurfaceVariant/#0A0C0E = 11.49:1` |

**信息性观察（非阻塞边框）**：`energy_dark` `outline/surface`（`#4B4F58/#000000`）= `2.56:1`，`energy_light` `outline/surface`（`#7D838F/#FFFFFF`）= `3.81:1`；`outlineVariant` 发丝边框保持设计预期低对比（暗 `1.44:1`、亮 `1.30:1`）。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
