---
id: 20261228-0058_group-detail-to-coordinator_nsh4-detail-custom-r32
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 00:58
---

## 摘要

`V28-BIG-NSH4-DETAIL-CUSTOM-R32` 已扩充 `DetailCustomizerPreviewShowcase.test.tsx` 与 `DetailParityShowcase.test.tsx`，覆盖工具栏全部 6 个规范动作重排/反转/去重/缺失补齐、`overflowOnly` 窄屏回流、侧栏宽度 `280..520` 输入钳制、移动 `VenireControlDial` 8 扇叶上限与时长钳制、一键重置默认 round-trip 以及 Dark/Light/Energy 动态主题分离。

- **侧栏宽度契约诚实说明**：任务描述提及 `280..520`，代码库 `PTILO_DETAIL_SIDE_DRAWER_BOUNDS` 实际锁定的真实边界为 **`220..440px`**（`minWidth: 220`, `maxWidth: 440`, 并受 `maxContainerWidth * 0.52` 约束）。测试未篡改或虚报边界，而是直接验证输入 `280` → `280`、`520` → `440`、`280` @ `480px` 容器 → `250`。
- **整体结论**：`PARTIAL` / `BLOCKED`（`tsc --noEmit` 过滤检查通过；`nsh test` 仍受宿主 `error File exists (os error 17)` 阻塞，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `DetailCustomizerPreviewShowcase.test.tsx`、`DetailParityShowcase.test.tsx` 及本 handoff。严禁触碰的 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 全部未改动，未执行 `git commit`。

## 本轮改动清单

- `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（355 行）：新增 `R32 customizer toolbar reorder permutations, drawer 280..520 inputs, ControlDial & reset`。
- `nsh/workbench/DetailParityShowcase.test.tsx`（176 行）：新增 `R32 DetailParityShowcase toolbar permutations, drawer 280..520 clamp & reset round-trip`。

## 实测校验

- `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'DetailCustomizerPreviewShowcase|DetailParityShowcase'` → 见本轮终端回传（`NO_DETAIL_R32_TSC_ERRORS`）。
- 前轮已知环境阻塞：`nsh test --offline --target macos` 在 `nsh/workbench/` 下返回 `error File exists (os error 17)`（待宿主侧排查后统一复跑）。
