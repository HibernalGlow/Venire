# 20261230-r168_hel-ui-dlg-btns

- **Task**: `V29-R168-HEL-UI-DLG-BTNS`
- **Target**: `nsh/packages/venire-ui/src/components/dialogs/PtiloDialogActionButtons.tsx`
- **Contracts**: All exported props & functions preserved (`PtiloDialogCancelButton`, `PtiloDialogConfirmButton`, `PtiloDialogActionRow` and `*Props`); zero new module imports (reused `detailParseHex` already exported by `../detail/detail_tokens`).

## Changes
1. **Dynamic Light/Dark Semantic Colors & Contrast**:
   - Fixed `PtiloDialogConfirmButton` `danger` pairing: replaced low-contrast `scheme.error` + `scheme.onErrorContainer` with M3 paired `scheme.errorContainer` + `scheme.onErrorContainer` plus a subtle `detailHexAlpha(scheme.error, isDark ? 0.45 : 0.32)` border when enabled.
   - Added pure WCAG relative-luminance helper (`channelLuminance`, `relativeLuminance`, `contrastRatio`, `ensureReadableForeground`) to automatically fall back to the highest-contrast scheme foreground token if a custom dynamic palette drops below `4.5:1`.
   - Tuned `isDark`-aware disabled opacity (`0.42`/`0.14` dark vs. `0.38`/`0.12` light), hover/active tint backgrounds on `PtiloDialogCancelButton` (`0.12`/`0.18` dark vs. `0.08`/`0.14` light), and hover/active opacity on `PtiloDialogConfirmButton`.
2. **Accessibility (`accessibilityLabel` / `accessibilityState`)**:
   - Added `formatButtonA11yLabel` with safe fallbacks (`"取消"` / `"确认"`), appending `"危险操作"` when `danger` is enabled and `"处理中"` when the single-fire guard is settled/busy (without duplicating existing wording).
   - Populated `accessibilityState={{ disabled: isDisabled(), busy: isBusy() }}` on both Cancel and Confirm buttons, deriving `busy` from `guard.isSettled()` / `isLocked()` when not externally disabled.

## Guardrails
- No edits to `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, `NSH-88` Telegram code, or `done_queue.jsonl`.
- No build/test/commit executed here (delegated to host AGY).
