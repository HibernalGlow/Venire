---
id: 20261228-0040_group-detail-to-coordinator_nsh4-detail-r28
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 00:40
---

## 摘要

`V28-BIG-NSH4-DETAIL-R28` 已完成核心图片详情页（`PtiloImageDetailPage.tsx`、`DetailLaneBPrimitives.tsx`、`detail_customizer_contract.ts`）深化与双 Showcase 测试扩充，补齐会话错误重试态、评论加载/错误/空态、缺失封面占位重试、桌面侧栏宽度钳制、工具栏 `primary`/`overflow` 重排边界、移动 `VenireControlDial` 无障碍标签与 Dark/Light/Energy 动态主题验证。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态审计与 `tsc --noEmit` 过滤检查通过；`nsh test` 返回 `error File exists (os error 17)`，且同尺寸 4-Panel `Match(<=12px) >= 95%` 尚未复测，**未标记 `VERIFIED`**）。
- **写域合规**：仅修改 `detail_customizer_contract.ts`、`DetailLaneBPrimitives.tsx`、`PtiloImageDetailPage.tsx`、`DetailCustomizerPreviewShowcase.test.tsx`、`DetailParityShowcase.test.tsx`、`backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md` 及本 handoff。未触碰 `App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/`，未执行 `git commit`。

## 实测命令与校验结果

- `tsc --noEmit -p nsh/workbench/tsconfig.json`（过滤 5 个目标文件）→ **`NO_DETAIL_TSC_ERRORS`**（exit `0`）
- 静态合规审计：
  - `PtiloImageDetailPage.tsx`（970 行）：硬编码 hex / `rgba(` / `numberOfLines` / `<svg` = **`0`**，`accessibilityLabel` = **`11`**
  - `DetailLaneBPrimitives.tsx`（527 行）：硬编码 hex / `rgba(` / `numberOfLines` / `<svg` = **`0`**，`accessibilityLabel` = **`5`**
  - `detail_customizer_contract.ts`（667 行）：硬编码 hex / `rgba(` / `numberOfLines` / `<svg` = **`0`**
  - `DetailCustomizerPreviewShowcase.test.tsx`（264 行）：仅 5 处既有主题 seed 断言 hex
  - `DetailParityShowcase.test.tsx`（143 行）：硬编码 hex / `rgba(` / `numberOfLines` / `<svg` = **`0`**
- `HOME=/Users/glow RUSTUP_HOME=/Users/glow/.rustup CARGO_HOME=/Users/glow/.cargo CARGO_TARGET_DIR=/Volumes/BOX/rossi-target build/nsh/nsh-latest/bin/nsh test --offline --target macos DetailCustomizerPreviewShowcase.test.tsx DetailParityShowcase.test.tsx` → **`error File exists (os error 17)`**（`EXIT_CODE=1`）

## 本轮改动清单

- `nsh/packages/venire-ui/src/components/detail/detail_customizer_contract.ts`（667 行）：新增 `clampPtiloDetailSideDrawerWidth` 与 `resolvePtiloDetailToolbarOverflow`（含 `PtiloDetailToolbarReflowResult`）。
- `nsh/packages/venire-ui/src/components/detail/DetailLaneBPrimitives.tsx`（527 行）：为 `LaneBBentoSurface` 补充 `accessibilityLabel`；新增语义化 `LaneBStatusNotice`（支持 `neutral` / `error` 双态及可选重试按钮）。
- `nsh/packages/venire-ui/src/components/detail/PtiloImageDetailPage.tsx`（970 行）：补齐 `sessionError` / `onRetrySession`、`isCommentsLoading` / `commentsError` / `onRetryComments`、`coverLoadError` / `onRetryCover` 与 `dialAccessibilityLabel`；接入 `clampPtiloDetailSideDrawerWidth` 与 `resolvePtiloDetailToolbarOverflow`；复用 `nsh-m3@0.3.3` `<Button>` 与 `<LoadingIndicator>`。
- `nsh/workbench/DetailCustomizerPreviewShowcase.test.tsx`（264 行）：新增 `R28 sideDrawer clamp helper & toolbar reflow boundaries across Dark/Light/Energy`。
- `nsh/workbench/DetailParityShowcase.test.tsx`（143 行）：新增 `R28 DetailParityShowcase covers Dark/Light/Energy schemes & dual desktop/mobile reflow`。
- `backlog/tasks/nsh-4 - Group-F-PtiloImageDetailPage-像素对齐至-95.md`（更新）。

## 待 `coordinator` 与后续轮次处理

- [ ] 排查 `nsh` 0.11.1 在 `nsh/workbench/` 下执行 `nsh test --offline` 报 `File exists (os error 17)` 的环境原因，复跑 `DetailCustomizerPreviewShowcase.test.tsx` 与 `DetailParityShowcase.test.tsx`。
- [ ] 完成 Wide Dark / Energy Dark / Energy Light 同尺寸 4-Panel 对比并确认 `Match(<=12px) >= 95%`。
- [ ] 将真实 `imageDetail.ts` 会话状态机接入新暴露的 `sessionError` / `commentsError` / `coverLoadError` props。
