# V28-IMPL-NSH37-THEME-TESTS-R42

- **Time**: 2026-12-28 01:44 -08:00
- **Group**: `group-dynamic-color` -> `coordinator`
- **Task**: `NSH-37`（扩充 `DynamicColorMatrix.test.tsx` 与 `SettingsStagePreviewShowcase.test.tsx`，覆盖 R41 `<ThemeProvider>` 降级保护、非法自定义种子全矩阵回退与 Energy 暗/亮双态）
- **Status**: `EDIT_COMPLETE_HOST_TEST_PENDING`（沙盒 `PATH` 无 `nsh` CLI，未标记 `Done`/`VERIFIED`）

## 1. 改动内容

1. `nsh/workbench/DynamicColorMatrix.test.tsx`（387 行，`9` 个 `test()`，`73` 个 `expect()`）：
   - 新增 `NSH-37 R42: ThemeProvider fallback guard, invalid seed matrix, and Energy dark/light dual mode`：
     - 覆盖 11 组非法自定义种子输入（`""`、`"   "`、`"#FFF"`、`"#12345"`、`"#12345678"`、`"#GGGGGG"`、`"3186FF"`、`"rgb(0,0,0)"`、`"not-a-hex"`、`null`、`undefined`），断言全部回退至 `VENIRE_PALETTE_PRESETS.energy.seed`（`#3186FF`）并保留中性灰度表面覆盖。
     - 通过 `resolveVenireM3ThemeSafe()`（与 R41 `tryResolveM3Theme` 同源）验证无 `--target` 上下文下不抛错、返回合法 `#RRGGBB` 暗/亮语义色板。
     - 断言 Energy 暗/亮双态 `surface`、`onSurface`、`primary` 严格区分、无苔青绿泄露、WCAG `>= 4.5:1`，并统一三端 `error` 色（暗 `#FF5A52` / 亮 `#BA1A1A`）。
2. `nsh/workbench/SettingsStagePreviewShowcase.test.tsx`（398 行，`8` 个 `test()`，`97` 个 `expect()`）：
   - 补充导入 `resolveVenireM3ThemeSafe`、`resolveVenireThemeColors`、`VenireExpressiveThemeProvider`、`VENIRE_ENERGY_SURFACES`。
   - 新增 `R42: ThemeProvider fallback guard, invalid custom seeds, and Energy dual-mode parity`：
     - 校验 `VenireExpressiveThemeProvider` 导出可用，并对 `ptiloSage` / `fuyunjian` / `rossiCrimson` / `energy` / `system` × `amoledBlack: [false, true]` 全组合调用 `resolveVenireM3ThemeSafe()` 验证无 `--target` 不抛错且 `onSurface`/`surface` 对比度 `>= 4.5:1`。
     - 补充 6 组非法自定义种子（含 `"#FFF"`、`"#12345678"`、`"rgb(0,0,0)"`）在 `energy` 与 `system` 下的确定性回退断言。
     - 校验 `getSettingsScheme(true/false, "energy")` 暗/亮表面、`error` 统一值（`#FF5A52` / `#BA1A1A`）及 `>= 4.5:1` 对比度。

## 2. 静态校验结果

- `python3` 校验（exit `0`）：
  - `DynamicColorMatrix.test.tsx`: `lines=387 tests=9 expects=73 counts={'(': (303, 303), '{': (74, 74), '[': (28, 28)} two_arg=0`
  - `SettingsStagePreviewShowcase.test.tsx`: `lines=398 tests=8 expects=97 counts={'(': (420, 420), '{': (68, 68), '[': (12, 12)} two_arg=0`
- 沙盒 `PATH` 无 `nsh` CLI，需在宿主机 / Zeron 实跑回归：
  - `nsh test --offline DynamicColorMatrix.test.tsx`
  - `nsh test --offline SettingsStagePreviewShowcase.test.tsx`

## 3. 约束遵守

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- 未在无宿主机 `nsh test` 实跑结果的情况下将任务标为 `Done`/`VERIFIED`。
