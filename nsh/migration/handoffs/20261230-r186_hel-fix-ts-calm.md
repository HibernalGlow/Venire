# V29-R186-HEL-FIX-TS-CALM 回执

- 日期：2026-12-30
- 范围：`nsh/workbench/src/flutter_parity/venire_design_system/calm_*.tsx`（6 文件）
- 结果：**37 → 0 TS 错误**（`nsh check --offline --format json` 实测：`calm_* errors: 0`，全仓剩余 1 个非本批错误）
- 行数核对（均 <=580 行，全部 1:1 导出保留）：
  - `calm_controls.tsx`: 467 行（5 → 0）
  - `calm_controls_part2.tsx`: 415 行（6 → 0）
  - `calm_controls_part3.tsx`: 373 行（6 → 0）
  - `calm_dialogs_and_nav.tsx`: 569 行（10 → 0）
  - `calm_dialogs_and_nav_part2.tsx`: 491 行（6 → 0）
  - `calm_feedback.tsx`: 563 行（4 → 0）
- 主要修复：
  1. `VenireGlyph` 的 `color` 统一改为 `() => string`；非法图标名对齐 `app_glyphs.ts`（`expandLess`/`expandMore` → `chevronUp`/`chevronDown`，`visibility`/`visibilityOff` → `eye`/`eyeOff`）。
  2. 移除 `<View>` 不支持的 `onPressIn`/`onPressOut` 与 JSX `key=`（含 `Button`、`MenuActionRow`、`CalmBottomNavCell`、`CalmToastCard`）。
  3. `onCleanup` → `cleanup`（3 个文件导入及调用点）。
  4. `calm_feedback.tsx` 相对引用 `../../../packages/...` → `../../../../packages/...`。
  5. `calm_dialogs_and_nav.tsx` 中 `readonly JSX.Element[]` 渲染为 `.map((a) => a)` 以满足 `nsh` `View` `children` 类型。
- 未碰 `vendor/`、`venire_swimlane`、`venire_telegram_ui`、`App.tsx` 与 `done_queue.jsonl`。
