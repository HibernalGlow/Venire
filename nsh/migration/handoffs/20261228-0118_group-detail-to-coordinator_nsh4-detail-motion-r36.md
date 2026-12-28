---
id: 20261228-0118_group-detail-to-coordinator_nsh4-detail-motion-r36
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 01:18
---

## 摘要

`V28-BIG-NSH4-DETAIL-MOTION-R36` 已完成 `components/detail/` 动效与 `reducedMotion` 审计，新增纯函数 `resolvePtiloDetailMotionConfig` 与 `isPtiloDetailLongImage`，并扩充 `DetailCustomizerPreviewShowcase.test.tsx` 与 `DetailImageSession.test.tsx` 覆盖 `reducedMotion`、长图阈值与多页 `select()` 越界保护。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤检查全绿；宿主机 `nsh test --offline` 既有 `error File exists (os error 17)` 阻塞，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `detail_customizer_contract.ts`、`DetailCustomizerPreviewShowcase.test.tsx`、`DetailImageSession.test.tsx` 及本 handoff。严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 全部未改动，未执行 `git commit`。

## 审计发现

- **手写组件（`components/detail/*.{ts,tsx}`，不含 `.gen.tsx`）**：均未直接写死 `animated: true` 动画；抽屉与扇形转盘的动效降级由 `VenireNonModalSideDrawer` / `VenireControlDial` 内部的 `useVenireMotion()` 统一管理。
- **生成文件提示（供 AST 管线后续处理，未改动）**：`PtiloDetailMedia.gen.tsx:34` 存在无条件 `scroll?.scrollTo({x, animated: true})`，后续可接入 `resolvePtiloDetailMotionConfig(reducedMotion).pageScrollAnimated`。

## 本轮改动清单

- `nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`：新增 `PtiloDetailMotionConfig`、`resolvePtiloDetailMotionConfig(reducedMotion)` 与 `isPtiloDetailLongImage(width, height)`（阈值 `>= 2.2`）。
- `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`：新增 `R36 reducedMotion drawer/toolbar/scroll contract & long-image aspect guards`。
- `nsh/workbench/DetailImageSession.test.tsx`：新增 `R36 multi-page boundary clamping, select() out-of-range & zero-page safety`。

## 实测校验

- `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'detail_customizer_contract|DetailCustomizerPreviewShowcase|DetailImageSession'` → 见本轮终端回传（`NO_DETAIL_R36_TSC_ERRORS`）。
