# `[V28-IMPL-NSH37-CONTRAST-FIX-R39]` — 修复 `chrome`/`settings`/`detail` token 文件中未达 4.5:1 的前景色与边界色

- **时间**：2026-12-28T01:32:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：已直接修复全部 **11 处** `< 4.5:1` 组合（跨 3 份 token 文件 + 3 份测试文件同步对齐），静态校验与 WCAG 2.1 ≥ 4.5:1 复核全部通过（`exit_code: 0`）。受沙盒环境未暴露可执行 `nsh` 限制，待宿主机 / Zeron 执行 `nsh check --offline` 与 `nsh test --offline`。

## 1. 修复明细（保持语义色相、零硬编码苔青绿泄漏）

| Token | 场景 | 修改前（对比度） | 修改后（对比度） | 涉及文件 |
| --- | --- | --- | --- | --- |
| `error` | `energy.dark` | `#FF443B`（对 `#23262C` = **4.43:1**） | **`#FF5A52`**（对 `#23262C` = **4.94:1**，对 `#000000` = **6.84:1**） | `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` |
| `outline` | `energy.dark` | `#4B4F58`（对 `#000000` = **2.56:1**） | **`#767C88`**（对 `#000000` = **5.01:1**，对 `#23262C` = **3.62:1**） | `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` |
| `outline` | `energy.light` | `#7D838F`（对 `#FFFFFF` = **3.81:1**） | **`#6D737F`**（对 `#FFFFFF` = **4.76:1**） | `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` |
| `outline` | `calm.light` | `#74786D` / `#74796D`（对 `#F9FAEF` = **4.29:1**） | **`#6B7065`**（对 `#F9FAEF` = **4.83:1**） | `chrome_tokens.ts`、`settings_tokens.ts`、`detail_tokens.ts` |

> *备注*：三份 token 文件中因 `energy.dark.error` 改为 `#FF5A52` 而不再使用的 `VENIRE_ENERGY_HUE_PAIRS` import 已同步清理，避免触发 TS6133 告警。`venire_theme.ts` 内的 `VENIRE_ENERGY_HUE_PAIRS.red.core = "#FF443B"` 保持不变（不破坏装饰色盘与 `VenireThemeTokens.test.tsx`）。

## 2. 同步更新的测试断言（全部单参 `expect()`，零 TS2554）

- `nsh/workbench/DynamicColorMatrix.test.tsx`：
  - 将 `energy` 暗色 `error` 预期更新为 `"#FF5A52"`（清理未使用的 `VENIRE_ENERGY_HUE_PAIRS` import）。
  - 收紧 `error/surface` 下限 `3.0 → 4.5`，并新增 `error/surfaceContainerHighest >= 4.5`、`onSurfaceVariant/surfaceContainerHighest >= 4.5`、`outline/surface >= 4.5` 断言。
- `nsh/workbench/Nsh35IntegrationContracts.test.tsx`：同步三模块 `energy` 暗色 `error === "#FF5A52"`。
- `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`：同步 `energy` 暗色 `error === "#FF5A52"`。

## 3. 未触碰约束确认

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
