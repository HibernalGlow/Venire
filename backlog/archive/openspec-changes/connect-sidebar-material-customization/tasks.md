# Tasks

## 1. Shared sidebar opacity

- [x] 1.1 Add a configurable material surface opacity to `VenireSidebar`, default it to 0.5, and test default plus custom opacity colors in the regular sidebar surface.

## 2. Ptilo customization

- [x] 2.1 Add a persistent opacity slider beside the desktop material switch, localize its label and percentage, and test that changing it updates both the visible sidebar and `PtiloSettingsStore`.

## 3. Unified runtime integration

- [x] 3.1 Listen for the saved material switch in the Venire single-window entry point, and wrap each multi-window module view with a module-aware chrome host that enables material only for Ptilo; verify the wrapper is scoped per native window and run focused package analysis/tests without compiling Windows.
- [x] 3.2 Validate the change with `openspec validate connect-sidebar-material-customization --strict` and `git diff --check`; keep Windows native compilation and real desktop screenshot evidence marked Unknown/Needs Verification.

## Out of scope

No material-type picker, arbitrary tint color, mobile setting, Windows target compilation, migration-ledger status change, or unrelated capability generation.
