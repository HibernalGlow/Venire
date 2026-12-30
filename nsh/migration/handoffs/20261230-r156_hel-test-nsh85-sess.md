# V29-R156-HEL-TEST-NSH85-SESS — `rossi_native_session.test.ts` 契约补测回执

- **时间**：2026-12-29 18:03 PST
- **改动文件**：`nsh/packages/reader-kit/src/rossi/rossi_native_session.test.ts`（末尾追加 5 条显式断言单测，零 `expect.objectContaining`）
- **未改动**：`RossiNativeReader.tsx`、`App.tsx`、`vendor/`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`done_queue.jsonl`

## 覆盖条目

1. `rossi-42`：验证 `openReaderSession` 重复 `dispose()` 仅下发一次 `"close"` 且后续 `run` 失效；校验 `RossiNativeReader.tsx` 中 `close`、`dismiss`（`popup -> panel -> loupe -> close`）、`escape` 绑定与 `onBack={close}`。
2. `rossi-50`：验证 `setDirection("rtl"/"ltr")` 转发、`onSettingsChanged` 的 `session()?.owns` 过滤，以及顶/底栏双处 `rtl` 与 `onToggleRtl` 同步接线。
3. `rossi-49`：验证 `setMode("vertical"/"double"/"paged")` 转发、`selectLayout` 重置变换及顶栏 `layoutMode`/`doublePage`/`onToggleDoublePage` 映射。
4. `rossi-48`：验证 `rotate(90)` 步进与 `rotate(-180)` 复位转发，以及顶栏 `rotationDeg`/`onRotateStep`/`onResetRotation` 接线。
5. `rossi-47`：验证 `applyReaderScale` 在 `fit_width`/`fit_height` 下归零缩放并在 `original` 下保留目标倍数；校验 `vertical` 退回 `paged`、`mod+0`、`fitMode` 与 `scaleText()` 全分支。

## 与规划文档的实读差异提示（供 AGY 跟进）

- `r142` 规划的 `let closing = false;` 幂等守卫尚未落入 `RossiNativeReader.tsx`，本测试按当前源码显式断言；若后续补入该守卫，需同步更新 `rossi-42` 正则。
- `r145` 规划的 `selectScale` 去嵌套（`r.setMode("paged")`）尚未落入 `RossiNativeReader.tsx`，当前测试锁定现有 `selectLayout("paged")` 接线；若后续执行该 1 行重构，需同步更新 `rossi-47` 断言。

## 宿主机 AGY 验证命令

```bash
bun test nsh/packages/reader-kit/src/rossi/rossi_native_session.test.ts
```
