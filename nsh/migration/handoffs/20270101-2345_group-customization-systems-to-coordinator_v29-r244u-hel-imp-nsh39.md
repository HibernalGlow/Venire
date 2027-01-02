# Handoff: V29-R244U-HEL-IMP-NSH39 (Top Bar Customization System — Granular Crux Events & Visual Parity Iteration)

- **From**: `group-customization-systems`
- **To**: `coordinator`
- **Task**: `NSH-39` (`ordinal: 39000`, `priority: highest`, `dependencies: []`)
- **Marker**: `[V29-R244U-HEL-IMP-NSH39]`
- **Date**: `2027-01-01 23:45 PST`
- **Status**: **PARTIAL** (`TopCustom.test.tsx` 3/3 PASS with 0 runtime warnings; Desktop/Mobile MAE & Match both improved over R240Z2; Rust `top_bar_config.rs` compiles cleanly with 0 errors/warnings, `--lib` test binary blocked by pre-existing `E0515` in unrelated `src/domain/bubbles/tests.rs:436`)

---

## 1. Summary of Completed Changes

### A. Framework-Agnostic Rust Core (`core/venire_state_core`)
- **Modified** `core/venire_state_core/src/domain/top_bar_config.rs`:
  - Added granular Crux events to `TopBarConfigEvent` so NSH TSX no longer needs to clone/construct full `TopBarZoneConfig` structs on every toggle/edit:
    - `ToggleShowSearchBox`
    - `ToggleMergeHeaderRows`
    - `SetTabDisplayMode { mode }`
    - `MoveTopBarAction { from_index, to_index }`
    - `SetTopBarActionPlacement { id, placement, available }` (enforces `is_slot_placeholder` never enters `Overflow`)
    - `SetTopBarActionShaped { id, shaped }`
    - `SetAllTopBarActionsShaped { shaped, available }` (preserves `is_slot_placeholder` unshaped invariant)
  - Added private `mutate_active_zone` helper scoping updates cleanly to either the active page override or global default.
  - Added targeted unit test `granular_events_mutate_active_scope_and_preserve_slot_invariants` verifying monotonic revision (`8`), slot placeholder overflow/shape invariants, and untouched global default.

### B. Isolated NSH-39 Verification Round (`r244u_hel_nsh39`)
Created isolated round directory `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/` (preserving prior `r240z2_hel_nsh39` and leaving all shared hotspot files untouched):
- **Fixed** `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/nsh-m3.shim.tsx`:
  - Added missing `secondaryContainer` / `onSecondaryContainer` role entries to `DARK_COLORS` (`#3E4A36` / `#D8E7CA`) and `LIGHT_COLORS` (`#D8E7CA` / `#121F0D`).
  - Completely eliminated the runtime `invalid value for style backgroundColor/color: Str("secondaryContainer"/"onSecondaryContainer")` warnings and restored the filled `0/5` badge pill background in `PtiloTopBarShapeToggleStrip`.
- **Adjusted** `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/App.tsx` based on pixel-band audit (`y`-band comparison against Flutter baselines):
  - Desktop Card 2 height tightened (`paddingTop: 10, paddingBottom: 11, marginTop: 10, gap: 9`) to bring Card 2 bottom edge and bottom peek card back into alignment with Flutter.
  - Section 4 & Card 3 `marginTop` tuned (`marginTop: 20` on section header; `marginTop: isMobile() ? 12 : 10` on Card 3).
- **Updated** `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/TopCustom.test.tsx` to write `nsh/topcustom_desktop_r244u.png` and `nsh/topcustom_mobile_r244u.png`.

---

## 2. Environment, Execution & Verification Results

- **Disk space check (`df -h`)**: `/System/Volumes/Data` has **2.5Gi free** (`100%` capacity). No clean rebuilds were triggered.
- **Zeron status**: `/Users/glow/.local/zeron-cli/zeron status` confirmed `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`. Calling `zeron tool call run_command --stdin` returned `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`, so per the no-dodge rule and `user:paseo-cli`, all verification ran inside a dedicated visible Paseo workspace (`"NSH-39 TopBar Customization (R244U)"`, terminal tab `nsh39-r244u`, project `Venire`).
- **Execution script**: `/tmp/run_nsh39_r244u.sh`, log captured to `/tmp/nsh39_r244u.log`.

| Verification Step | Command | Exit Code | Result |
| --- | --- | --- | --- |
| Rust Core unit tests | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path /Users/glow/Base/Code/Freya/Venire/core/venire_state_core/Cargo.toml --lib top_bar_config` | `101` | `top_bar_config.rs` compiled with **0 errors / 0 warnings**; lib test binary blocked by pre-existing `error[E0515]` in unrelated `src/domain/bubbles/tests.rs:436` (not modified to respect parallel ownership). Also 1 pre-existing warning in `src/domain/rossi_video_page_tests.rs:3`. |
| NSH macOS screenshot test | `cd nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39 && /Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline TopCustom.test.tsx` | `0` | **`3 tests: 3 passed, 0 failed (3.4s)`**, **0 runtime warnings**. |
| Desktop 4-panel composite | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...desktop.png ...topcustom_desktop_r244u.png ...desktop_r244u_4panel.png "NSH-39 TopCustom Desktop R244U"` | `0` | **`MAE=6.98`, `Match(<=12)=89.3%`** |
| Mobile 4-panel composite | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...mobile.png ...topcustom_mobile_r244u.png ...mobile_r244u_4panel.png "NSH-39 TopCustom Mobile R244U"` | `0` | **`MAE=14.35`, `Match(<=12)=82.4%`** |

### Delta vs R240Z2
| Viewport | Size | R240Z2 | R244U (This Round) | Improvement |
| --- | --- | --- | --- | --- |
| Desktop | `1920×1210` | `MAE=7.56`, `88.8%` | **`MAE=6.98`, `89.3%`** | `MAE -0.58`, **`+0.5pp`** |
| Mobile | `586×1210` | `MAE=15.10`, `81.2%` | **`MAE=14.35`, `82.4%`** | `MAE -0.75`, **`+1.2pp`** |

### Artifact Paths
- Desktop Flutter baseline: `nsh/migration/screenshots/group_p0_topcustom/flutter/desktop.png`
- Desktop NSH capture: `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/nsh/topcustom_desktop_r244u.png`
- Desktop 4-panel: `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/compare/nsh39_topcustom_desktop_r244u_4panel.png`
- Mobile Flutter baseline: `nsh/migration/screenshots/group_p0_topcustom/flutter/mobile.png`
- Mobile NSH capture: `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/nsh/topcustom_mobile_r244u.png`
- Mobile 4-panel: `nsh/migration/screenshots/group_customization_systems/r244u_hel_nsh39/compare/nsh39_topcustom_mobile_r244u_4panel.png`

---

## 3. Hotspot Boundaries & Remaining Blockers (`PARTIAL`, NOT `VERIFIED`)

- **Shared hotspot files NOT touched**: `nsh/workbench/App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`.
- **Why status remains `PARTIAL`**:
  1. `core/venire_state_core` lib test compilation is blocked by pre-existing `error[E0515]` in `src/domain/bubbles/tests.rs:436` (owned by bubbles task).
  2. Pixel parity is `89.3%` (Desktop) / `82.4%` (Mobile), below the `95%` promotion gate; remaining diffs are glyph rendering (`drawChromeGlyph` vs `MaterialIcons-Regular.otf`), ~2–4px font metrics, and Flutter's own red/yellow debug overflow stripe on the mobile baseline (intentionally NOT replicated).
  3. Coordinator wiring (`shared-file-request`):
     - Connect `TopBarConfigState` / `TopBarConfigEvent` (including the 7 new granular events) through `venire-state-nshm` and `freyaSharedStore.ts`.
     - Integrate `<PtiloTopBar>` + `<PtiloTopBarCustomizerPanel>` into `nsh/workbench/App.tsx`.
     - Free disk space on `/System/Volumes/Data` (currently `2.5Gi` free).
