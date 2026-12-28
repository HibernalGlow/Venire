---
id: 20261228-0122_group-detail-to-coordinator_nsh4-detail-final-r37
from: group-detail
to: coordinator
task: NSH-4
type: handoff
status: open
created: 2026-12-28 01:22
---

## 摘要

`V28-BIG-NSH4-DETAIL-FINAL-R37` 已完成 `NSH-4`（`components/detail/`）最终静态质量核验与 `App.tsx` 只读合入检查：17 个手写文件单文件行数全部 `<= 1000`，排除令牌表 `detail_tokens.ts` 后硬编码 hex / `rgba(` / `<svg` / `numberOfLines` 全部清零，`tsc --noEmit` 过滤检查全绿，`reducedMotion`、桌面/移动双态、错误重试态与 `App.tsx` 接入点全部核查完毕。

- **整体结论**：`PARTIAL` / `BLOCKED`（静态终检与 `tsc --noEmit` 全绿；宿主机 `nsh test --offline` 既有 `error File exists (os error 17)` 阻塞，且同尺寸 4-Panel `Match(<=12px) >= 95%` 尚未复测，**未标记 `VERIFIED`**）。
- **写域合规**：本轮为只读终检 + 新增本 handoff，未修改任何源码或热点文件（`App.tsx`、`theme.json`、`venire-ui/src/index.ts`、`ledger/`、`vendor/`、`flutter/` 均未改动），未执行 `git commit`。

## 最终质量核验结果

1. **单文件行数检查（全部 `<= 1000` 行，共 17 个手写文件 / `6,690` 行）**：
   - 最大文件：`PtiloImageDetailPage.tsx`（`977` 行）、`PtiloMangaSeriesWorkspaceAdapter.tsx`（`797` 行）、`detail_customizer_contract.ts`（`787` 行）、`DetailLaneBPrimitives.tsx`（`529` 行）、`PtiloNovelExternalOpenAdapter.tsx`（`507` 行），其余 12 个文件均 `< 480` 行。
2. **静态规则清零**：
   - 16 个非令牌手写文件：硬编码 hex / `rgba(` / `<svg` / `numberOfLines` = **`0`**（`ZERO_VIOLATIONS_EXCL_TOKENS`）。
   - `accessibilityLabel` 关键页：`PtiloImageDetailPage.tsx: 13`、`DetailLaneBPrimitives.tsx: 7`。
3. **TypeScript 全量过滤校验**：
   - `tsc --noEmit -p nsh/workbench/tsconfig.json | grep -E 'components/detail/|imageDetail|DetailImageSession|DetailCustomizerPreviewShowcase|DetailParityShowcase|DetailShowcase|DetailRealShowcase'` → **`NO_DETAIL_FINAL_TSC_ERRORS`**（exit `0`）。
4. **核心能力终检**：
   - `reducedMotion`：`resolvePtiloDetailMotionConfig(reducedMotion)` 与 `isPtiloDetailLongImage(w, h)` 已在 `detail_customizer_contract.ts` 落盘并覆盖测试（注：`PtiloDetailMedia.gen.tsx:34` 生成文件待 AST 管线后续接入）。
   - 桌面/移动双态：桌面 `VenireNonModalSideDrawer` 宽度严格钳制（`220..440px` & `maxContainerWidth * 0.52`），窄屏工具栏 `primary`/`overflow` 自动回流，移动 `VenireControlDial` 具备无障碍标签。
   - 错误重试与空态：`imageDetail.ts`（189 行）已暴露 `sessionError`、`isCommentsLoading`、`commentsError`、`coverLoadError`、`retrySession`、`retryComments` 并完成 `DetailImageSession.test.tsx` 单测。
5. **`App.tsx` 只读合入检查**：
   - 导入 `L33-34` / `L62-63`、状态 `L379-382` / `L424` / `L618-627` / `L886-891`、挂载 `<PtiloImageDetailPage />` `L905-922`；待 Coordinator 解除阻塞后透传错误重试 props 与 `~/.freya/` 持久化配置。

## 剩余阻塞与待办（移交 `coordinator`）

- [ ] 解除宿主机 `nsh` 0.11.1 在 `nsh/workbench/` 下 `error File exists (os error 17)`，执行 R33 handoff 中的一键回归脚本实跑全部 5 个 Detail 测试文件。
- [ ] 补采缺失真实 Flutter 移动基线截图并执行 4-Panel 对比，确认 Wide Dark / Energy Dark / Energy Light `Match(<=12px) >= 95%`。
