# V28-R66-HEL-FIX-LIBRARY-TESTS-TS Handoff

- **日期**: 2026-12-29
- **任务**: 修复 `nsh/workbench/PtiloLibraryRealData.test.tsx`（23 处报错）与 `nsh/workbench/PtiloLibraryButtons.test.tsx`（11 处报错）
- **参考诊断**: `/tmp/nsh_check_0808.json`
- **提交状态**: 未执行 `git commit`；未修改 `vendor/`

## 根因分析

两份测试文件误用了不存在的 `nsh/test` API：

1. `open(() => <PtiloLibraryPage ... />, { width, height })`：引发 `TS2345`，`nsh/workbench/.nsh/types/nsh/test.d.ts` 中 `open()` 首参数为模块路径 `string`（参照同目录 `XFlareDetail.test.tsx` / `XFlareDetailHarness.tsx` 范式）。
2. `app.get(...)` 与 `app.query(...)`：引发 `TS2339`，`App` 接口无 `get`/`query` 方法，应改用 `app.shows("id:<testID>")`、`app.press("id:<testID>")`、`app.texts("id:<testID>")`。

## 改动清单

- 新增 `nsh/workbench/PtiloLibraryButtonsHarness.tsx`：封装 `PtiloLibraryPage` 的 6 种测试模式（`desktop-wired`、`mobile-wired`、`desktop-fallback`、`mobile-fallback`、`desktop-inert`、`mobile-inert`），通过 `signal`、`View`、`Text`（未使用 `Each`/`VNode`/`If`，列表使用 `.map()`，返回类型 `JSX.Element`）与 `nsh-m3` `Button` 暴露模式切换与回调计数日志。
- 修复 `nsh/workbench/PtiloLibraryButtons.test.tsx`（11 处 TS 报错）：改为 `open("./PtiloLibraryButtonsHarness.tsx", ...)`，断言改为 `app.shows("id:...")` 与 `app.texts("id:...")`，点击选择器统一为 `"id:..."`。
- 新增 `nsh/workbench/PtiloLibraryRealDataHarness.tsx`：封装 `PtiloLibraryPage` 的 6 种真实数据/状态模式（`default`、`fixtures`、`loading`、`error-retry`、`error-refresh`、`real`），暴露 `onRetry`/`onRefresh` 日志节点。
- 修复 `nsh/workbench/PtiloLibraryRealData.test.tsx`（23 处 TS 报错）：改为 `open("./PtiloLibraryRealDataHarness.tsx", ...)`，所有 `app.get`/`app.query` 替换为 `app.shows("id:...")`，回调断言改为 `app.texts("id:lib-real-log-...")`。

## 待宿主验证项

- 沙箱内执行 `/Users/glow/.nsh/bin/nsh --version` 返回 `Operation not permitted`，且环境中无独立 `tsc`。
- 请宿主复跑：
  1. `nsh check --offline`（确认上述两份测试及新增两份 Harness 零 TS 报错）
  2. `nsh test PtiloLibraryButtons.test.tsx PtiloLibraryRealData.test.tsx`（确认运行时交互断言；另外 `PtiloLibraryPage.tsx` 源码静态 grep 仅检出 `lib-bookmarks-empty-card`，未检出 `lib-curation-empty-card`、`lib-history-empty-card`、`lib-state-loading`、`lib-state-error`、`lib-state-retry-btn`，如运行时用例报缺少这些 testID，需对应补齐 `PtiloLibraryPage.tsx`）
