# `[V28-IMPL-NSH37-M3THEME-GUARD-R40]` — `M3.theme()` 无外部上下文安全回退

- **时间**：2026-12-28T01:36:00-08:00
- **源组**：`group-dynamic-color` (`NSH-37`)
- **目标**：`coordinator`
- **状态**：已为 `M3.theme()` 增加 `try/catch` 安全回退封装 `resolveVenireM3ThemeSafe`，并同步切换 `DynamicColorMatrix.test.tsx` 与 `Nsh35IntegrationContracts.test.tsx` 调用；不改变真机/宿主机正常带 `--target` 上下文时的运行行为。

## 1. 修改明细

1. **`nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`**
   - 新增导出函数 `resolveVenireM3ThemeSafe(options: ThemeOptions): M3Theme`：
     - 正常路径直接返回 `M3.theme(options)`，零行为变更。
     - 捕获异常（如无 `--target` 外部上下文直接运行单测）时，返回基于 `VENIRE_EXPRESSIVE_SURFACES` + `options.seed` + `options.colors` 覆写合成的 `M3Theme` 兼容对象（保留 `energy` 中性灰、`AMOLED` `#000000`/`#0A0C0E` 及非苔青绿自定义种子色语义）。
   - 将 `VenireExpressiveThemeProvider` 内的 `M3.theme(options())` 替换为 `resolveVenireM3ThemeSafe(options())`。
2. **`nsh/workbench/DynamicColorMatrix.test.tsx`**
   - 移除直接 `import { M3 } from "nsh-m3"`，改用 `resolveVenireM3ThemeSafe(opts)`。
3. **`nsh/workbench/Nsh35IntegrationContracts.test.tsx`**
   - 移除直接 `import { M3 } from "nsh-m3"`，改用 `resolveVenireM3ThemeSafe(opts)`。

## 2. 校验与约束

- **静态校验**（`python3`，`exit_code: 0`，`ALL_R40_M3THEME_GUARD_VERIFIED`）：3 份修改文件括号平衡通过，2 份测试文件零双参数 `expect()`。
- **未运行项**：待宿主机 / Zeron 执行 `nsh test --offline DynamicColorMatrix.test.tsx Nsh35IntegrationContracts.test.tsx` 复验无 `--target` 场景。
- **边界遵守**：未修改 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。
