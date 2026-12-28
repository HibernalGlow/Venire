# V28-IMPL-NSH37-PROVIDER-GUARD-R41

- **Time**: 2026-12-28 01:42 -08:00
- **Group**: `group-dynamic-color` -> `coordinator`
- **Task**: `NSH-37`（为 `VenireExpressiveThemeProvider` 内的 `nsh-m3` `<ThemeProvider>` 增加运行时可用性检测与降级透传 `props.children`）
- **Status**: `EDIT_COMPLETE_HOST_TEST_PENDING`（沙盒 `PATH` 无 `nsh` CLI，未标记 `Done`/`VERIFIED`）

## 1. 改动内容

仅修改 `nsh/packages/venire-ui/src/components/expressive/expressive_theme.tsx`（567 行）：

1. 新增内部单次探测函数 `tryResolveM3Theme(options: ThemeOptions): { readonly theme: M3Theme; readonly available: boolean }`：
   - 正常宿主/真机/带 `--target` 上下文：`M3.theme(options)` 成功，返回 `{ theme, available: true }`（行为与改造前完全一致）。
   - 无 `--target` 的外部测试运行时：`M3.theme(options)` 抛错时捕获并返回 `{ theme: staticFallbackCssVars, available: false }`。
2. 保留导出 API `resolveVenireM3ThemeSafe(options: ThemeOptions): M3Theme`，改为直接委托 `tryResolveM3Theme(options).theme`，无破坏性变更，不影响 `DynamicColorMatrix.test.tsx` 与 `Nsh35IntegrationContracts.test.tsx`。
3. `VenireExpressiveThemeProvider` 内改为调用 `const resolved = computed(() => tryResolveM3Theme(options()))`：
   - 避免对 `M3.theme(options)` 的重复调用（全文件去注释后仅保留 1 处 `M3.theme(options)`）。
   - `resolved().available === true` 时正常包裹 `<ThemeProvider ...>{props.children}</ThemeProvider>`。
   - `resolved().available === false` 时直接透传 `{props.children}`，同时仍保留外层 `<VenireExpressiveThemeContext.Provider value={state}>`，保证 `useVenireExpressiveTheme()` 响应式语义色访问不中断且 `<ThemeProvider>` 不抛错。

## 2. 静态校验结果

- `python3` 括号平衡检查（exit `0`）：`(: 148/148`, `{: 96/96`, `[: 12/12`。
- `python3` 去注释 `M3.theme(...)` 调用检查（exit `0`）：`['M3.theme(options)']`（仅 1 处）。
- `python3` 关键符号检查：包含 `tryResolveM3Theme`、`resolveVenireM3ThemeSafe` 与 `resolved().available ?` 三元保护。
- 沙盒 `command -v nsh` 返回 `NSH_NOT_IN_PATH`，因此本次未能实跑 `nsh test --offline GlobalCustomizersContract.test.tsx`，需在宿主机 / Zeron 执行回归验证：
  - `nsh test --offline GlobalCustomizersContract.test.tsx`
  - `nsh test --offline DynamicColorMatrix.test.tsx`
  - `nsh test --offline Nsh35IntegrationContracts.test.tsx`

## 3. 约束遵守

- 未修改 `nsh/workbench/App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/`、`vendor/`、`flutter/`。
- 未执行 `git commit`。
- 未在无宿主机 `nsh test` 实跑结果的情况下将任务标为 `Done`/`VERIFIED`。
