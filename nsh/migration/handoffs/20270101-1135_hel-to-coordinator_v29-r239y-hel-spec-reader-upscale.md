# Handoff: [V29-R239Y-HEL-SPEC-READER-UPSCALE]

- **From**: `hel`
- **To**: `coordinator`
- **Status**: `PARTIAL_IMPLEMENTED_BLOCKED_ON_VERIFY` (never mark `VERIFIED` without live tests & 4-panel parity screenshots)
- **Date**: `2027-01-01 11:35 -0800`
- **Task Tag**: `[V29-R239Y-HEL-SPEC-READER-UPSCALE]`
- **Authoritative Sources**:
  - `vendor/rossi/openspec/changes/add-reader-force-upscale-and-quick-settings/` (`proposal.md`, `design.md`, `tasks.md`, `specs/rossi-reader-enhancements/spec.md`)
  - `vendor/rossi/lib/reader/super_resolution_gate.dart`
  - `vendor/rossi/lib/page/comic_read/widgets/chrome/top/reader_upscale_status_chip.dart`
  - `vendor/rossi/lib/page/comic_read/widgets/chrome/top/reader_upscale_detail_popover.dart`
  - `vendor/rossi/lib/page/comic_read/widgets/chrome/top/reader_translate_toolbar_chip.dart`
  - `vendor/rossi/lib/page/comic_read/widgets/chrome/top/reader_translate_detail_popover.dart`
  - `flutter/packages/venire_design_system/lib/src/ui/venire_swipe_toggle_capsule.dart`

## Changed Files (No Shared Hotspots Touched)

1. `nsh/workbench/ext/venire-reader/src/enhance.rs`
   - Removed the extra `if force && decision.output_pixels > MAX_UPSCALE_OUTPUT_PIXELS { return UpscaleGateDecision::Skip("exceeds_48mp_cap"); }` guard so `force = true` bypasses the `1.1×` display-gain threshold, `48 MP` output pixel cap, resolution threshold, and conditional skip rules while preserving invalid-dimension protection (`<= 0`).
   - Updated unit test `gate_skips_high_res_unless_forced_and_enforces_48mp_only_when_unforced`.
2. `nsh/workbench/ext/venire-reader/src/reader_core.rs`
   - Added `reset_page((sw, sh))` inside `set_upscale_resolution_threshold` and `set_upscale_conditional` so previously skipped pages are immediately re-evaluated when threshold or conditional rules change.
   - Confirmed `on_session_opened` and `on_closed` reset `force_upscale` via `ReaderViewModel::default()` (session-only memory state, never persisted).
3. `nsh/packages/venire-ui/src/components/expressive/VenireSwipeToggleCapsule.tsx`
   - Added `onLongPressStart` / `onLongPressEnd` (`500ms` timer, cancelled on move `>= 6px`, pointer end/cancel, or unmount).
   - Wired `useVenireActionGlow()` (`fireGlow("shuffleOn" | "shuffleOff", anchor)` + `recordTapDots(anchor, lean)`) on swipe/right-click/tap active flips.
   - Added `motion().tier === "off"` zero-`<Canvas>` static degradation path using `backgroundColor` / `borderColor` / `borderWidth` and pill radius.
4. `nsh/packages/reader-kit/src/rossi/RossiUpscalePopover.tsx`
   - Styled `reader-force-upscale-card` with `tertiaryContainer` / `onTertiaryContainer` / `tertiary` border when `effectiveForce()` is true.
   - Rendered explicit **「拓展面板」** button (`testID="reader-upscale-open-drawer-button"`) calling `props.onClose()` then `props.onOpenFullSettings?.()`.
5. `nsh/packages/reader-kit/src/rossi/RossiReaderTopBar.tsx`
   - Replaced `VenireSuperellipseButton` in `upscaleCapsule` and `translateCapsule` with `VenireSwipeToggleCapsule` (`swipeAxis={props.availableWidth >= 520 ? "horizontal" : "vertical"}`, right-click toggle, long-press compare/edit hooks).
   - Added compact `强制` badge (`testID="rossi-tool-upscale-force-badge"`) using `tertiaryContainer` / `onTertiaryContainer` when `upscale().forceUpscale` is true.
   - Wired `onOpenFullSettings={props.onOpenUpscaleDrawer ?? props.onOpenSettings}` on `RossiUpscalePopover`.
   - Wrapped top bar root with `<VenireActionGlowLayer placement="foreground" testID="rossi-reader-topbar-glow-layer">`.

Shared hotspot files (`App.tsx`, `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`, `vendor/`, `flutter/`) were **not** modified.

## Verification Results & Blockers

| Check | Command | Exit Code | Result / Blocker |
| --- | --- | --- | --- |
| Zeron status | `/Users/glow/.local/zeron-cli/zeron status` | `0` | `Engine: running (pid 69143)`, `IPC: listening on 127.0.0.1:27654`, `Mode: synced` |
| Zeron `run_command` | `/Users/glow/.local/zeron-cli/zeron tool call run_command --stdin` | `1` | `Error: neither ZERON_RUN_FILE nor ZERON_MCP_URL is set — run this from a Zeron agent session` |
| Rust unit test | `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline --manifest-path nsh/workbench/ext/venire-reader/Cargo.toml --lib enhance::tests` | `126` / `1` | Sandbox denied `/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin/cargo` (`Operation not permitted`, folder boundary); default `cargo` attempted DNS sync offline; `/Users/glow/.cargo/bin/cargo` absent |
| NSH test (`RossiOcrOverlay.test.tsx`, `Nsh99ReaderProjection.test.tsx`) | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline ...` | `1` | `error nsh-m3: Cargo.toml: nsh-core requires nsh 0.12.0; this is nsh 0.11.1: update nsh` |
| NSH test (`RossiReader.test.tsx`) | `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/packages/reader-kit/src/rossi/RossiReader.test.tsx` | `1` | `no app around it (an App.tsx or nsh.json)` |
| 4-Panel Screenshot Parity | `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py ...` | Not run | Blocked by `nsh 0.11.1` vs `0.12.0` mismatch and lack of live Zeron MCP session env. No screenshots generated; no MAE/Match fabricated. |

## Remaining Steps for Coordinator / Follow-Up Runner

1. Connect `/Users/glow/.rustup/toolchains/stable-aarch64-apple-darwin/bin` (or run inside a Zeron agent session) and execute:
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline -p venire-reader --lib enhance::tests`
   - `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --offline -p venire-reader --lib reader_core::tests`
2. Upgrade `build/nsh/nsh-latest/bin/nsh` to `0.12.0` (matching `nsh-m3`), then run:
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/RossiOcrOverlay.test.tsx`
   - `/Users/glow/Base/Code/Freya/Venire/build/nsh/nsh-latest/bin/nsh test --target macos --offline nsh/workbench/Nsh99ReaderProjection.test.tsx`
3. Wire dedicated `VenireNonModalSideDrawer` (`>= 600dp`) vs adaptive sheet (`< 600dp`) host callback in `RossiNativeReader.tsx` for `onOpenUpscaleDrawer` if a separate picture-tab drawer entry distinct from the 6-tab settings sheet is required.
4. Capture real Flutter and NSH screenshots at identical dimensions/themes/states (desktop & mobile) and run `uv run --no-project --with pillow python nsh/migration/tools/compare_parity.py <flutter_png> <nsh_png> <out_png> <title>`.
