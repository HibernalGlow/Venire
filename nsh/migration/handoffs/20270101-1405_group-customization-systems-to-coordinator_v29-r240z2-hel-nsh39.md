# Handoff: V29-R240Z2-HEL-FEAT-NSH39 (Top Bar Customization System)

- **From**: `group-customization-systems`
- **To**: `coordinator`
- **Task**: `NSH-39` (`ordinal: 39000`, `priority: highest`, `dependencies: []`)
- **Marker**: `[V29-R240Z2-HEL-FEAT-NSH39]`
- **Date**: `2027-01-01 14:05 PST`
- **Status**: **PARTIAL** (Rust Core unit tests 5/5 PASS; isolated NSH macOS screenshot tests 3/3 PASS; Mobile parity improved **+15.1pp** over R6; Desktop/Mobile still below 95% gate; shared hotspot wiring deferred to `coordinator`)

---

## 1. Summary of Completed Work

### A. Framework-Agnostic Rust Core (`core/venire_state_core`)
Created pure Rust Crux-style state machine mirroring `ptilo_top_bar_config.{dart,ts}` with zero UI/framework dependencies:
- **Added** `core/venire_state_core/src/domain/top_bar_config.rs`:
  - `TOP_BAR_CONFIG_SCHEMA_VERSION = 1`
  - All 21 `PTILO_TOP_BAR_PAGE_IDS` (19 Ptilo + `rossi:discover`, `rossi:bookshelf`)
  - Enums: `TopBarTabMode`, `HeaderItemPlacement`, `MobileBubblePlacement` (parses legacy `IN_TOP_BAR` / `IN_BOTTOM_DOCK` / `FLOATING_ABOVE_DOCK`), `RossiPageStyle`, `RossiPageEdge`
  - Structs: `HeaderItemRule`, `AvailableActionDescriptor`, `TopBarZoneConfig`, `TopBarCustomization`, `PartitionedTopBarRules`
  - Pure functions: `default_top_bar_actions`, `move_rule`, `set_rule_placement` (enforces `is_slot_placeholder` never enters `Overflow`), `set_rule_shaped`, `set_all_shaped`, `normalize_rules`, `partition_rules`, `sanitize_zone_config`, `sanitize_customization`, `TopBarCustomization::from_json_lenient`
  - Crux monotonic-revision state machine: `TopBarConfigEvent`, `TopBarConfigEffect::PersistSettings`, `TopBarConfigView`, `TopBarConfigState` (`apply` / `view` with draft/preview/commit/discard/reset/hydrate)
  - 5 unit tests covering 21 scopes, slot overflow guard, normalize/move ordering, corrupted JSON recovery, and draft→discard→commit→re-hydrate monotonic revision.
- **Modified** `core/venire_state_core/src/domain/mod.rs`: exported `pub mod top_bar_config;`.

### B. Isolated NSH-39 Harness & Mobile/Desktop Parity Iteration
Created isolated round directory `nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39/` (leaving prior `r237s_hel_nsh39` and shared hotspot files untouched):
- Fixed missing `REMOVE` icon export in `nsh-m3-icons.shim.ts` (required by `venire_top_workspace_rule_editor_stage_views.tsx`).
- Updated `TopCustom.test.tsx` to write `nsh/topcustom_desktop_r240z2.png` and `nsh/topcustom_mobile_r240z2.png`.
- Compacted mobile Control Row buttons (`width/height: 26`, `glyph: 13`) in `r240z2_hel_nsh39/App.tsx` so all 3 tabs + 5 actions fit inside `586px` (`292.5px` logical) without right-edge overflow.
- Measured exact 2× Retina horizontal content bands against Flutter baselines and aligned vertical card/header spacing across both desktop and mobile (iter1 → iter2 → iter3).

---

## 2. Verification Commands, Exit Codes & Metrics

All commands executed locally on `glow-air` inside a dedicated Paseo terminal (workspace `"NSH-39 TopBar Customization (R240Z2)"`, tab `nsh39-verify`, project `Venire`) after `zeron status` confirmed engine running (`Mode: synced`, `IPC: listening on 127.0.0.1:27654`).

1. **Rust Core Unit Tests**:
   - Command: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib top_bar_config`
   - Exit code: `0`
   - Result: `5 passed; 0 failed; 0 ignored; 0 measured; 230 filtered out; finished in 0.00s` (zero warnings in `top_bar_config.rs`; 2 pre-existing unused-import warnings in `reader_bindings/tests.rs` and `rossi_video_page_tests.rs`).

2. **NSH Real macOS Screenshot Test (iter3)**:
   - Command: `cd nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39 && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopCustom.test.tsx`
   - Exit code: `0`
   - Result: `3 tests: 3 passed, 0 failed (3.8s)`
   - Runtime warnings noted (non-fatal): `warn invalid value for style backgroundColor: Str("secondaryContainer")` and `color: Str("onSecondaryContainer")` (token names passed without hex resolution inside isolated shim for the `0/5` badge).

3. **4-Panel Parity Composites (`compare_parity.py`, iter3)**:
   - Command: `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>`
   - Exit codes: `0` (both desktop and mobile)

| Viewport | Size | R6 Baseline | R240Z2 iter1 | R240Z2 iter3 (Final) | Delta vs R6 |
| --- | --- | --- | --- | --- | --- |
| Desktop | `1920×1210` | `MAE=7.00`, `91.0%` | `MAE=7.47`, `89.5%` | `MAE=7.56`, `88.8%` | `-2.2pp` |
| Mobile | `586×1210` | `MAE=22.28`, `66.1%` | `MAE=21.03`, `72.1%` | `MAE=15.10`, `81.2%` | **`+15.1pp`** (`MAE -7.18`) |

### Artifact Paths
- Desktop Flutter baseline: `nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png`
- Desktop NSH capture: `nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39/nsh/topcustom_desktop_r240z2.png`
- Desktop 4-panel: `nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39/compare/nsh39_topcustom_desktop_r240z2_4panel.png`
- Mobile Flutter baseline: `nsh/migration/screenshots/group_p0_topcustom/flutter/mobile.png`
- Mobile NSH capture: `nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39/nsh/topcustom_mobile_r240z2.png`
- Mobile 4-panel: `nsh/migration/screenshots/group_customization_systems/r240z2_hel_nsh39/compare/nsh39_topcustom_mobile_r240z2_4panel.png`

---

## 3. Visual Diff Analysis & Why Status Is `PARTIAL`

- **Mobile (`81.2%`)**: Major improvement — right-edge overflow in Card 1 Control Row is completely gone, and Card 1 / Section 2 / Card 2 / Section 4 / Card 3 align tightly vertically with Flutter. Remaining deltas are:
  1. Flutter's own mobile baseline screenshot contains a red/yellow debug overflow stripe on the `Ptilo` row (intentionally NOT copied into NSH).
  2. Icon glyph rendering differences (`Canvas` `drawChromeGlyph` vs `MaterialIcons-Regular.otf`).
  3. Unresolved `secondaryContainer` / `onSecondaryContainer` token string on the `0/5` badge in the isolated shim.
- **Desktop (`88.8%`)**: Geometry closely matches Flutter; remaining diffs are primarily icon glyph rendering (`drawChromeGlyph` vs `MaterialIcons`), minor ~2–4px vertical/horizontal font metric shifts in Card 2 & Card 3, and the `0/5` badge token warning.
- **Hotspot files NOT modified** (clean boundaries preserved):
  - `nsh/workbench/App.tsx`
  - `nsh/theme.json`
  - `nsh/packages/venire-ui/src/index.ts`
  - `nsh/migration/ledger/`
  - `vendor/`, `flutter/`

---

## 4. Next Steps for Coordinator (`shared-file-request`)

1. Wire `core/venire_state_core/src/domain/top_bar_config.rs` (`TopBarConfigState` / `TopBarConfigEvent` / `TopBarConfigEffect::PersistSettings`) through `venire-state-nshm` and `freyaSharedStore.ts` so `ptilo_top_bar_config.ts` delegates state mutations to Rust Core while keeping the existing TSX API intact.
2. Fix token resolution in `ptilo_top_bar_editor.tsx` (`secondaryContainer` / `onSecondaryContainer` → resolved hex from `chrome_tokens` / `nsh/theme.json`) to eliminate the runtime style warning and match the `0/5` badge fill.
3. Tune desktop `marginTop` / font metrics & `MaterialIcons` glyph parity to clear `Match(<=12) >= 95%` before promoting `NSH-39` to `VERIFIED` in `nsh/migration/ledger/`.
