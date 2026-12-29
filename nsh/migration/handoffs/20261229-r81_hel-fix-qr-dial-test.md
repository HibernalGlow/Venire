# Handoff: V29-R81-HEL-FIX-QR-DIAL-TEST

- **From**: helium (`@hel`)
- **To**: coordinator / host runner
- **Date**: 2026-12-29
- **Status**: FIXED (pending host `nsh test` rerun)

## 1. Root Cause & Judgment

Both failures in `nsh/workbench/QuickReviewDialAlignment.test.ts` share a **single implementation bug** in `isQuickReviewRightAnchored` (`nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts:172-178`) — **not** stale test assertions:

```ts
// Before (line 177)
export function isQuickReviewRightAnchored(
  placement: QuickReviewDialPlacement,
  isPhone: boolean,
): boolean {
  const resolved = resolveQuickReviewDialPlacement(placement, isPhone);
  return resolved !== "dial_bottom_left" && resolved !== "bar_bottom_left";
}
```

### Cross-check with Flutter Source
- `flutter/packages/venire_design_system/lib/src/ui/venire_control_dial.dart:65-69` defines `isRightAnchored` with the same negation (`resolved != dialBottomLeft && resolved != barBottomLeft`), which returns `true` for `barBottomCenter`.
- Flutter's `VenireControlDial.build()` (`venire_control_dial.dart:336`) avoided the bug by switching directly on `resolved` (`case VenireControlDialPlacement.barBottomCenter: Alignment.bottomCenter`) instead of calling `isRightAnchored`.
- In NSH, `resolveQuickReviewDialLayout` (`ptilo_quick_review_models.ts:208, 227-231`) consumes `isRight` **before** checking `placement === "bar_bottom_center"`, making the `"center"` branch dead code:
  ```ts
  const isRight = isQuickReviewRightAnchored(config.placement, isPhone);
  ...
  const justifyContent = isRight
    ? "flex-end"
    : placement === "bar_bottom_center"
      ? "center"
      : "flex-start";
  ```

### Impact on the 2 Failed Assertions
1. **Line 160 (`expect(emptyLayout.justifyContent).toBe("center")`)**: `allNone` uses `placement: "bar_bottom_center"`; `isRight` evaluated to `true`, so `justifyContent` returned `"flex-end"` instead of `"center"`.
2. **Line 230 (`expect(layout.isRight).toBe(c.expectedIsRight)`)**: in the `barDisplayMode: "iconOnly"` passthrough matrix, case `{ placement: "auto", isPhone: false }` resolves to `"bar_bottom_center"`, where `layout.isRight` returned `true` instead of `false` (`showIconOnly` itself already matched).

## 2. Minimal Change Applied

- File: `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts` (line 177)
```diff
-  return resolved !== "dial_bottom_left" && resolved !== "bar_bottom_left";
+  return resolved === "dial_bottom_right" || resolved === "bar_bottom_right";
```

### Call-site Check
- `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts:208` (`resolveQuickReviewDialLayout`): now yields `isRight: false` and `justifyContent: "center"` for `bar_bottom_center`, while keeping `dial_bottom_right` / `bar_bottom_right` (`true` / `"flex-end"`) and `dial_bottom_left` / `bar_bottom_left` (`false` / `"flex-start"`) unchanged.
- `nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_control_dial.tsx:13`: imports `isQuickReviewRightAnchored` (unused directly) and reads `resolveQuickReviewDialLayout`.
- `nsh/packages/venire-ui/src/components/quick_review/PtiloQuickReviewChromeAdapter.tsx:427`: reads `resolveQuickReviewDialLayout`.

## 3. Constraint Compliance
- No `git commit` performed.
- Did **not** modify `nsh/workbench/App.tsx`, `vendor/`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, or `nsh/migration/ledger/`.
- Test file `nsh/workbench/QuickReviewDialAlignment.test.ts` was left untouched.

## 4. Verification Status
- `/Users/glow/.local/zeron-cli/zeron status`: `Engine: running (pid 695)`, `IPC: not listening on 127.0.0.1:27654`.
- `nsh test QuickReviewDialAlignment.test.ts`: **待宿主复跑** — 沙箱拦截 `/Users/glow/.nsh/bin/nsh`（exit code `126`, `Operation not permitted`）。
  - Host rerun command:
    ```bash
    cd /Users/glow/Base/Code/Freya/Venire/nsh/workbench && /Users/glow/.nsh/bin/nsh test QuickReviewDialAlignment.test.ts
    ```
- `git diff nsh/packages/venire-ui/src/components/quick_review/ptilo_quick_review_models.ts`: 仅修改 `isQuickReviewRightAnchored` 第 177 行（注：该文件中 `resolveQuickReviewDialLayout` 等块为先前工作区已存在的未暂存改动，本任务未动）。
