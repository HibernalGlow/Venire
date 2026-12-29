---
id: 20261230-r103_hel-motion-top3
from: hel-r103
to: coordinator
task: NSH-68
type: handoff
status: open
created: 2026-12-29 10:40
---

## 摘要

按 `20261229-r89_hel-nsh68-motion-gap.md` 落地第 3 处最高优先级硬编码 tween 残留 `PtiloTagArticleMotion.ts`（**未修改** `VenireEnergyHaloDecorator.tsx` 与 `VenireEnergyHeaderHorizon.tsx`），将其接入 `expressive_motion.tsx` 临界阻尼弹簧与 `VenireMotionScope` 门控契约，并在 `Nsh68MotionTokensGuard.test.ts` 补充纯 `nsh/test` 断言（零 `node:*` 导入）。未执行 `git commit`，未写 `done_queue.jsonl`。

## 改动清单

1. **`nsh/packages/venire-ui/src/components/tag_article_cards/PtiloTagArticleMotion.ts`**
   - 移除硬编码 `durationMs: 180` 字面量与手写 `easeOutCubic`（`1 - Math.pow(1 - t, 3)`）。
   - 引入 `expressive_motion.tsx` 的 `evaluateVenireSpringCurve`、`resolveM3MotionToken`、`resolveVenireMotionSpec`、`VENIRE_CRITICAL_SPRINGS`、`VENIRE_MOTION_DURATIONS`、`VenireMotionSpec`、`VenireMotionTier`。
   - `PTILO_TAG_ARTICLE_MOTION.hoverLift` 新增 `role: "surfaceCard"`、`m3Token: resolveM3MotionToken("surfaceCard")`（`"defaultSpatial"`）、`spring: VENIRE_CRITICAL_SPRINGS.fastSpatial`，`durationMs` 替换为 `VENIRE_MOTION_DURATIONS.themeEffects`（同为 `180`，零回归），保留 `curve` 与 `maxLiftPx: -4` 向后兼容。
   - 新增 `resolveArticleHoverLiftMotionSpec(tier = "rich", systemDisableAnimations = false)` 对接 `VenireMotionScope` 4 档位与系统减动效信号。
   - `evalArticleHoverLift(elapsedMs, durationMs = PTILO_TAG_ARTICLE_MOTION.hoverLift.durationMs, spec?)` 内部改为调用 `evaluateVenireSpringCurve(spec?.spring ?? PTILO_TAG_ARTICLE_MOTION.hoverLift.spring, t)`；当 `spec?.isInstant`（`off` / 系统减动效）或 `durationMs === 0` 时瞬时落位（`elapsedMs <= 0 ? 0 : 1`）。

2. **`nsh/workbench/Nsh68MotionTokensGuard.test.ts`**
   - 新增 `NSH-68 Guard #7` 纯 `nsh/test` 用例（零 `node:*` 导入）：
     - 校验 `role === "surfaceCard"`、`m3Token === resolveM3MotionToken("surfaceCard")`、`durationMs === VENIRE_MOTION_DURATIONS.themeEffects`、`spring` 等于 `VENIRE_CRITICAL_SPRINGS.fastSpatial` 且 `isCriticallyDamped === true`、`maxLiftPx === -4`。
     - 校验边界钳制：`evalArticleHoverLift(-10) === 0`、`0 -> 0`、`180 -> 1`、`9999 -> 1`、`durationMs === 0` 瞬时落位。
     - 校验 `[0, 30, 60, 90, 120, 150, 180]` 上单调非递减、零超调（恒在 `[0, 1]`），且中点 `90ms` 与 `evaluateVenireSpringCurve` 一致。
     - 校验 `resolveArticleHoverLiftMotionSpec("off", false)` 与 `resolveArticleHoverLiftMotionSpec("rich", true)` 均返回 `isInstant: true`、`durationMs: 0` 并瞬时落位；`reduced` 档位关闭空间变换且 `durationMs <= 150`。

## 约束与环境核验

- **禁改文件核验**：未修改 `VenireEnergyHaloDecorator.tsx`、`VenireEnergyHeaderHorizon.tsx`、`vendor/`、`nsh/theme.json`、`nsh/packages/venire-ui/src/index.ts`、`nsh/migration/ledger/` 及 `nsh/workbench/App.tsx`。
- **`App.tsx` 行数**：实测 `437` 行（`<= 600`）。
- **单测静态自检**：`Nsh68MotionTokensGuard.test.ts` 仅含 `import { expect, test } from "nsh/test"`，零 `node:*` 导入；`toBeCloseTo` 匹配器已在仓内多个 `.test.*` 中验证使用。
- **磁盘空间与未执行项**：因宿主机 `/Volumes/BOX` 当前已满（仅剩 `4.9Mi`），本轮严格未执行任何 `cargo build/check/test`、`nsh build/check` 或大文件复制；`git -C /Users/glow/Base/Code/Freya/Venire status` 在当前沙箱目录权限下返回 `Operation not permitted`（未影响精确文件写入与静态检查）。

## 待办事项（宿主清盘后复跑）

- [ ] 待 `/Volumes/BOX` 清盘后，在宿主执行：
  - `nsh check --offline`
  - `nsh test --target unit`（重点确认 `workbench/Nsh68MotionTokensGuard.test.ts` 与 `workbench/TagArticleCardsShowcase.test.tsx` 全绿）
- [ ] 由协调者统一检查 diff 并决定是否提交（本轮未 `git commit`）。
