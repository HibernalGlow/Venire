---
id: 20261228-0112_group-detail-to-coordinator_nsh4-detail-smoke-r35
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 01:12
---

## 摘要

`V28-BIG-NSH4-DETAIL-SMOKE-R35` 已完成 `DetailShowcase.tsx/.test.tsx`、`DetailRealShowcase.tsx/.test.tsx` 与 `DetailParityShowcase.test.tsx` 全量静态审计（硬编码 hex、`rgba(`、`<svg`、`numberOfLines`、`accessibilityLabel`），并向 3 个测试文件补充了多页越界、双端侧栏钳制、窄屏工具栏回流与快捷键/缩放/旋转边界断言。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤检查全绿；宿主机 `nsh test --offline` 既有 `error File exists (os error 17)` 阻塞，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `DetailShowcase.test.tsx`、`DetailRealShowcase.test.tsx`、`DetailParityShowcase.test.tsx` 及本 handoff。严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 全部未改动，未执行 `git commit`。

## 静态审计明细

| 文件 | 硬编码 hex | `rgba(` | `<svg` | `numberOfLines` | `accessibilityLabel` | 说明 |
| --- | --- | --- | --- | --- | --- | --- |
| `DetailShowcase.tsx` | 2（mock 数据：`artistAccentHex`, `pageColors`） | 0 | 0 | 0 | 0（harness 壳层；内嵌 `PtiloImageDetailPage` 含 `13` 处） | 无 UI 样式硬编码 |
| `DetailRealShowcase.tsx` | 13（mock 数据：`colorHex`, `fallbackColor`） | 0 | 0 | 0 | 0（harness 壳层） | 无 UI 样式硬编码 |
| `DetailShowcase.test.tsx` | 0 | 0 | 0 | 0 | — | 新增 `R35 DetailShowcase contract bounds & Dark/Light/Energy schemes` |
| `DetailRealShowcase.test.tsx` | 0 | 0 | 0 | 0 | — | 新增 `R35 DetailRealShowcase dual-viewport clamping & toolbar reflow guards` |
| `DetailParityShowcase.test.tsx` | 0 | 0 | 0 | 0 | — | 新增 `R35 DetailParityShowcase keyboard shortcuts, zoom & rotation smoke guards` |

## 实测校验

- `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'DetailShowcase|DetailRealShowcase|DetailParityShowcase'` → 见本轮终端回传（`NO_DETAIL_R35_TSC_ERRORS`）。
