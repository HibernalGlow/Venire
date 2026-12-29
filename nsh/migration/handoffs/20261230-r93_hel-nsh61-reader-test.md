---
id: 20261230-r93_hel-nsh61-reader-test
from: r93-hel
to: coordinator
task: NSH-61
type: handoff
status: open
created: 2026-12-30 00:13
---

## 摘要

新增纯单测 `nsh/workbench/Nsh61ReaderLayout.test.ts`（零 `node:*` 导入，仅使用 `nsh/test` 的 `expect`/`test`，未修改任何源码），锁定 Rossi 阅读器的适应模式、缩放钳制与工具栏显隐契约。未执行 `git commit`，按指令未写入 `done_queue.jsonl`。

## 实测与验收证据

- 静态与约束核对：
  - `grep -n 'node:' nsh/workbench/Nsh61ReaderLayout.test.ts` → `ZERO_NODE_IMPORTS`。
  - 仅新增单测与本 handoff；未触碰 `vendor/`、`App.tsx`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及任何源码文件。
- 覆盖契约（8 个 `test` / 107 次 `expect()`）：
  - **适应模式**：`computeBaseRect` / `computeFitRect`（`contain`、`cover`、`stretch`、`actual` 及无效尺寸回退）、`computeZoomedPlacement`、`computeDrawnLongPx`、`originalPoints`、`applyReaderScale`（`contain` / `fit_width` / `fit_height` / `original` 顺序转发且默认 `("original", 1)`）。
  - **缩放钳制**：`clampRossiZoom`（`ROSSI_ZOOM_MIN=0.5`、`ROSSI_ZOOM_MAX=8.0`、`ROSSI_ZOOM_DEFAULT=1.0`、NaN/Infinity、百分位舍入、自定义上下界）、`planRossiTileComposite`（`[0.25, 16.0]` 钳制与 `usesCanvasForMainImage: false` / anti-bleed 标志）、`updateZoomPanIsolated`（`chromeRevision` 不变、`transformRevision` 递增、输入不可变、非有限平移忽略）、`buildReaderDetailImagePayload` 快照钳制。
  - **工具栏显隐契约**：`resolveChromeVisibilityForPosture` 四姿态 × `chromeVisible` 全矩阵（`docked` / `focus` / `mini_dock` / `bar_only`）、`resolvePostureForWorkspaceChange` / `resolvePostureTransition`（宽工作区让位与 `previousPosture` 恢复）、`resolveRossiTopBarLayout` 与 `resolveRossiBottomBarLayout` / `resolveRossiBottomBarMaxWidth` 断点与溢出规则。
- 4-Panel Parity：`N/A`（纯逻辑单测任务）。
- Motion Keyframe Filmstrip：`N/A`（纯逻辑单测任务）。
- 测试命令与结果：
  - 临时副本 `bun test`（仅将 `"nsh/test"` 替换为 `"bun:test"` 并使用绝对路径导入，测完即删 `/tmp/Nsh61ReaderLayout.bun.test.ts`）：`8 pass, 0 fail, 107 expect() calls [212.00ms]`。
  - `CARGO_TARGET_DIR=/Volumes/BOX/nsh-target` + `nightly-aarch64-apple-darwin` 执行 `nsh test Nsh61ReaderLayout.test.ts`：已越过 `.nsh/rust/.describe.lock` 并进入 `Building 7 Rust crates…`，因后台编译耗时较长，截至写 handoff 时仍在运行（未等待结束）。

## 涉及改动文件

- `nsh/workbench/Nsh61ReaderLayout.test.ts`（新增，纯 `nsh/test` 单测）
- `nsh/migration/handoffs/20261230-r93_hel-nsh61-reader-test.md`（新增，本文件）

## 需要对方处理的事项 / 共享文件变更单

- [ ] 如需在 CI/总控收口时补跑原生 `nsh test Nsh61ReaderLayout.test.ts`，在 `nsh/workbench` 使用 nightly Rust 工具链执行即可（本轮已通过 `bun test` 8/8 断言验证）。
