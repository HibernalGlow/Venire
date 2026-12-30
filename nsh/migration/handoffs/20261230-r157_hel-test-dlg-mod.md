# V29-R157-HEL-TEST-DLG-MOD Handoff

- Date: 2026-12-30
- Scope: Unit tests for `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.ts`
- Added:
  - `nsh/packages/venire-ui/src/components/dialogs/ptilo_dialog_models.test.ts`
  - `nsh/migration/handoffs/20261230-r157_hel-test-dlg-mod.md`

## Coverage
- `buildPtiloTagActionMenuItems`:
  - Default 6 items and exact order when optional capability flags are omitted.
  - Active states (`isFavorite`, `isMuted`, `isSelected`) + `canCopyLink: true` (7 items, icons, labels, `checked`, `danger`).
  - Empty array return when all capabilities are disabled and empty `tag: ""`.
  - Individual flag opt-outs and `canCopyLink` `false`/`undefined` omission.
- `createPtiloDialogSubmitGuard`:
  - Initial `pending` / `!isSettled()` state.
  - Single-fire `confirmOnce` / `cancelOnce` ordering (`onConfirm`/`onCancel` before `onRestoreFocus`) and mutual exclusion.
  - Omitted optional callbacks (`onRestoreFocus` / `onCancel`).
  - `reset()` lifecycle recovery and cross-instance isolation.

## Constraints & Verification
- Uses `import { describe, expect, test } from "nsh/test";`.
- No `expect.objectContaining`, no `node:*` imports, no mocks of target functions.
- No production code, `App.tsx`, `vendor/`, `theme.json`, `venire-ui/src/index.ts`, `ledger/`, or `done_queue.jsonl` touched.
- Tests/build/commit left to host AGY (only `view_file` / `write_to_file` invoked).
