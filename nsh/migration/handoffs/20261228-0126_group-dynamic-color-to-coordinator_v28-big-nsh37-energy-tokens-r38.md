# `[V28-BIG-NSH37-ENERGY-TOKENS-R38]` — `NSH-37` 主题令牌单测与 Energy 暗/亮 WCAG 最终验收对照表

- **时间**：2026-12-28T01:26:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：已新增 `venire_theme.ts` 专属单元测试 `nsh/workbench/VenireThemeTokens.test.tsx`，三份主题测试文件（共 **18 `test()` / 158 `expect()`**）全部通过括号平衡与零双参数 `expect()` 静态校验；`VENIRE_ENERGY_SURFACES` 暗/亮全 10 组阶梯表面对比度全部远超 WCAG AAA（**13.66:1 – 18.91:1**）。受当前沙盒环境未暴露可执行 `nsh` 限制，待宿主机 / Zeron 复跑 `nsh test --offline`。

## 1. 新增文件

- `nsh/workbench/VenireThemeTokens.test.tsx`（4 `test()` / 28 `expect()`）：
  1. `VENIRE_DESKTOP_FEEL` 交互契约不变量（`hoverAlpha=0.08`、`pressAlpha=0.12`、`rippleEnabled=false`、`hoverBounceEnabled=false`、`bottomSheetDisallowed=true`、`springOvershoot=false`）。
  2. `VENIRE_CALM_SEEDS` 与 `VENIRE_ENERGY_HUE_PAIRS` 合法 `#RRGGBB` 格式、区分度与 `red.core === "#FF443B"`。
  3. `VENIRE_ENERGY_SURFACES` 暗/亮全阶梯表面（`canvas`/`surfaceLow`/`surfaceContainer`/`surfaceHigh`/`neutralTonal`）合法 hex、零苔青绿泄漏与 WCAG AA 对比度护栏。
  4. `VENIRE_EXPRESSIVE_SURFACES` 暗/亮全语义角色 WCAG 对比度护栏。

## 2. `VENIRE_ENERGY_SURFACES` 暗/亮 WCAG 2.1 实测报告（10/10 PASS）

| 模式 | 前景 / 背景 | 色值 | 对比度 | 等级 |
| --- | --- | --- | ---: | --- |
| `energy.dark` | `neutralInk / canvas` | `#F2F3F5 / #000000` | **18.91:1** | AAA |
| `energy.dark` | `neutralInk / surfaceLow` | `#F2F3F5 / #0D0E10` | **17.39:1** | AAA |
| `energy.dark` | `neutralInk / surfaceContainer` | `#F2F3F5 / #151619` | **16.30:1** | AAA |
| `energy.dark` | `neutralInk / surfaceHigh` | `#F2F3F5 / #1E2024` | **14.69:1** | AAA |
| `energy.dark` | `neutralInk / neutralTonal` | `#F2F3F5 / #23262C` | **13.66:1** | AAA |
| `energy.light` | `neutralInk / canvas` | `#181A1F / #FFFFFF` | **17.41:1** | AAA |
| `energy.light` | `neutralInk / surfaceLow` | `#181A1F / #F7F8FA` | **16.38:1** | AAA |
| `energy.light` | `neutralInk / surfaceContainer` | `#181A1F / #F0F2F5` | **15.52:1** | AAA |
| `energy.light` | `neutralInk / surfaceHigh` | `#181A1F / #E7E9EE` | **14.33:1** | AAA |
| `energy.light` | `neutralInk / neutralTonal` | `#181A1F / #E7E9EF` | **14.34:1** | AAA |

## 3. 最终验收对照表（3 份测试文件覆盖矩阵）

| 验收维度 | `VenireThemeTokens.test.tsx` | `DynamicColorMatrix.test.tsx` | `SettingsStagePreviewShowcase.test.tsx` |
| --- | :---: | :---: | :---: |
| 用例数 / 断言数 | 4 `test()` / 28 `expect()` | 7 `test()` / 48 `expect()` | 7 `test()` / 82 `expect()` |
| 双参数 `expect()` (TS2554) | **0** | **0** | **0** |
| 自定义种子色 | — | ✅ `#7B5EA7` / `#C87A19` | ✅ `#FF6600` / `#0066FF` |
| 预设色板（8/8 / `ptiloSage` / `calm_m3e`） | ✅ `VENIRE_CALM_SEEDS` / `VENIRE_EXPRESSIVE_SURFACES` | ✅ 8/8 预设 + 三模块对齐 | ✅ UI + seed 断言 |
| `AMOLED` 纯黑覆写 | — | ✅ 5 组暗色 `#000000` | ✅ 4 组暗色 `#000000` |
| `Energy` 暗/亮双态 + R30 `error` | ✅ 10/10 阶梯表面 AAA | ✅ 三模块零绿色泄漏 + `#FF443B`/`#BA1A1A` | ✅ 解耦 + `#FF443B`/`#BA1A1A` |
| 非法种子回退 | — | ✅ 3 种非法输入 | ✅ 6 种非法输入 |

## 4. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
