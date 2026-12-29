---
task_id: NSH-72
dispatch_id: V29-R88-HEL-NSH72-ROSSI-TEST
tier: Helium
date: 2026-12-29
mode: read-only-audit-plus-pure-unit-test
status: TEST_WRITTEN (HOST_RERUN_PENDING_NSH_SANDBOX)
author: r88_hel
touches_vendor: false
touches_shared_files: false
git_commit: false
---

# NSH-72 Rossi 放大镜 / 径向菜单纯契约核对与独立单测（R88 Helium）

承接 `nsh/migration/handoffs/20261229-r72_neon-nsh72-rossi-core.md`，本轮仅做只读核对并新增独立纯单测 `nsh/workbench/Nsh72RossiMagnifier.test.ts`（408 行，严禁 `node:*` 导入，仅使用 `nsh/test` 的 `test`/`expect`）。**未修改任何业务源码、`vendor/`、`flutter/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 或 `nsh/workbench/App.tsx`**，亦未执行 `git commit`。

## 1. 只读核对结论

- **`nsh/packages/reader-kit/src/rossi/rossi_reader_contract.ts`**：
  - `RossiReaderPanelId` 已声明 `"magnifier"` 面板占位，尚无独立的 `RossiMagnifierOverlay.tsx`。
  - 已提供缩放/页码/旋转纯边界函数：`clampRossiZoom`（`[0.5, 8.0]`，`NaN`/`Infinity` 回退 `1.0`）、`clampRossiPageIndex`、`normalizeRossiRotationDeg`（整圈归零，非零旋转可供上层禁用放大镜）、`updateZoomPanIsolated`（仅递增 `transformRevision`，保持 `chromeRevision` 不变）、`resolveVisibleSpreadIndices`、`buildReaderDetailImagePayload`。
- **`nsh/packages/reader-kit/src/rossi/rossi_tile_crop_planner.ts`**：
  - 已具备放大镜/高清采样可复用的纯几何边界函数：`computeFitRect`、`computeZoomedPlacement`、`computeVisiblePart`（UV `[n0, n1, n2, n3]` 严格 clamp 至 `[0, 1]`，离屏/零尺寸返回 `null`，`upscale=true` 返回 `resizeAlg: "nearest"`）、`isEnlargedForNearest`（`>= 2.0x` 阈值 + 视频/球面/多帧守卫）、`wantsDetailCrop`、`computeAntiBleedPad`、`computeAntiBleedFrameLayout`、`planRossiTileComposite`（`zoom` clamp `[0.25, 16.0]`，跨 `generation` 隔离，主图禁走 `<Canvas>`）。
- **`nsh/packages/reader-kit/src/rossi/rossi_native_session.ts`**：
  - `openReaderSession` 提供单例会话所有权防护：`<= 0`/非整数/`NaN`/`Infinity` 返回 `null`；新会话覆盖后旧句柄 `owns()` 为 `false`，`run()` / `dispose()` 不会误操作或误关新会话；重复 `dispose()` 幂等。
- **`nsh/packages/reader-kit/src/rossi/RossiNativeReader.tsx` & `rossi_reader_i18n.ts`**：
  - 原生 `gpuView("venire-reader/viewport")` 已暴露 `loupeX`/`loupeY`/`loupeSize`（开关 `160`/`0`）及 `transitionMs`（`reduceMotion() ? 110 : 190`）；i18n 已注册 `loupe: ["放大镜", "Magnifier"]`。
- **`nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts`**：
  - 该文件为 **Ptilo 快捷回顾单环轮盘**（非 Rossi 1–3 环 `wulfperl::operation_binding::radial`），目前是 `nsh/` 中唯一包含径向角度与槽位边界纯函数的模块：`computeQuickReviewDialInwardAngles`、`updateDialTuning`（`radius` `[72, 128]`、`buttonSize` `[42, 64]`、`longPressDelayMs` `[60, 400]`）、`addDialRadialSlot`/`removeDialRadialSlot`/`moveDialRadialSlot`（`1..8` 槽位）、`resolveQuickReviewDialLayout`（右锚定逆序保留 `originalIndex` 与中心 `tap: -1`）、`resolveQuickReviewKeyboardAction`。
  - 与 R72 结论一致：Rossi 多环 `RadialMenu.tsx` 与 `RossiMagnifierOverlay.tsx` 仍待 `core/rossi_reader_domain` 下沉完成后落地。

## 2. 新增单测文件

- `nsh/workbench/Nsh72RossiMagnifier.test.ts`（408 行，6 个 `test()` 用例，仅导入 `nsh/test`，零 `node:*` 导入）：
  1. `rossi magnifier panel contract, zoom/page clamps, and rotation normalization`
  2. `isolated zoom/pan transform preserves chromeRevision and guards non-finite deltas`
  3. `magnifier UV crop clamping stays within [0,1] and enforces nearest sampling when enlarged`
  4. `anti-bleed frame padding, zoom clamps, and cross-generation detail isolation`
  5. `openReaderSession isolates singleton ownership and prevents stale dispose races`
  6. `existing NSH radial dial angle, tuning clamps, slot bounds, and keyboard resolution`

## 3. 自主验证结果与待宿主复跑项

| # | 命令 | 退出码 | 关键输出 / 说明 |
|---|---|---:|---|
| 1 | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Data dir: /Users/glow/.zeron` / `Mode: synced` / `Engine: running (pid 695)` / `IPC: not listening on 127.0.0.1:27654` |
| 2 | `/Users/glow/.nsh/bin/nsh --version` | `126` | stderr: `/bin/sh: /Users/glow/.nsh/bin/nsh: Operation not permitted`（沙箱拦截 `~/.nsh`，未强行重试） |
| 3 | `grep -n "node:" nsh/workbench/Nsh72RossiMagnifier.test.ts` | `0` | 仅命中第 6 行注释 `with zero node:* imports`，零 `node:*` 导入 |
| 4 | `wc -l nsh/workbench/App.tsx nsh/workbench/Nsh72RossiMagnifier.test.ts` | `0` | `App.tsx`: **437**（<=600 红线通过）；`Nsh72RossiMagnifier.test.ts`: **408** |
| 5 | `git status --short vendor/ flutter/ nsh/theme.json nsh/packages/venire-ui/src/index.ts nsh/migration/ledger nsh/workbench/App.tsx nsh/workbench/Nsh72RossiMagnifier.test.ts` | `0` | `? vendor/ptilo`、`m vendor/rossi`（既有状态，本轮未碰）；`?? nsh/workbench/Nsh72RossiMagnifier.test.ts` |

### 待宿主环境复跑（解除 `~/.nsh` 沙箱后）
```bash
cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench
~/.nsh/bin/nsh test Nsh72RossiMagnifier.test.ts --target macos
```
