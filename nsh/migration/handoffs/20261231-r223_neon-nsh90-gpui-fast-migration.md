# [V29-R223-NEON-NSH90] NSH-90 Handoff — Skwir & NSH Host Migration to `gpui-fast 0.1.25`

- **Task**: `NSH-90` (`ordinal: 90000`)
- **Marker**: `[V29-R223-NEON-NSH90]`
- **Date**: 2026-12-31
- **Status**: `PARTIAL / BLOCKED` (**NOT `VERIFIED`** — see Remaining Blockers below)
- **Unified Cargo Target**: `CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target`
- **Host / Runner**: `glow-air` (`client:run_command`; `zeron status` returned `Engine: running (pid 695)` with `IPC: not listening on 127.0.0.1:27654`, `zeron tool list` failed with `neither ZERON_RUN_FILE nor ZERON_MCP_URL is set`; Paseo daemon at `127.0.0.1:6767` returned `ECONNREFUSED`)

---

## 1. Completed Scope & Changed Files

All source edits are strictly scoped to `/Users/glow/Base/Code/Freya/Wulfperl` (plus this append-only handoff in `/Users/glow/Base/Code/Freya/Venire/nsh/migration/handoffs/`). Shared hotspot files (`nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, `nsh/migration/ledger/`) were **not** touched.

### A. Platform Clipboard File Protocol & Idle Inhibit (Preserved in Both `standalone` and `embedded`)
- **Added** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/platform/src/clipboard_files.rs`
  - macOS `NSPasteboard` implementation preserving patches `0100`, `0103`, `0105`: byte-for-byte percent-encoded `file://` URLs, per-file `NSPasteboardTypeFileURL` + first-item `NSPasteboardTypeString`, Finder `file:///.file/id=...` references preserved verbatim without blocking on filesystem, `changeCount`-keyed `OwnFiles` cache preserving macOS `cut` semantics, `take_gone()` detection, and unit tests. Active unconditionally (never gated behind `desktop-host`).
- **Added** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/platform/src/idle_inhibit.rs`
  - macOS `NSProcessInfo::beginActivityWithOptions_reason` (`NSActivityIdleDisplaySleepDisabled | NSActivityUserInitiated`) RAII guard.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/platform/src/lib.rs` — exported `clipboard_files` and `idle_inhibit`.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/platform/Cargo.toml` — added `NSPasteboard` and `NSPasteboardItem` features to `objc2-app-kit`.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/ui/src/clipboard.rs` and `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/ui/src/terminal.rs` — rewired all file clipboard operations to `skwir_platform::clipboard_files`, removing calls to patched `gpui::ClipboardFiles` / `write_files_to_clipboard` / `read_files_from_clipboard` / `clear_clipboard_files` / `clipboard_files_moved` / `on_clipboard_files_*`.

### B. 3D Gating (`models-3d`, Default OFF) & `desktop-host` Isolation
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/ui/Cargo.toml` — added `default = ["desktop-host"]`, `desktop-host = []`, `models-3d = []`.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/skwir/Cargo.toml` — added `default = ["mimalloc", "desktop-host"]`, `desktop-host = ["skwir-ui/desktop-host"]`, `models-3d = ["dep:skwir-plugin-models", "skwir-ui/models-3d"]`, made `skwir-plugin-models` optional.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/skwir/src/lib.rs` — gated `skwir_plugin_models::PreviewPlugin` under `#[cfg(feature = "models-3d")]`.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/ui/src/lib.rs`, `elements/mod.rs`, `preview.rs`, `shell.rs` — gated `model_preview`, `elements::model`, `turns_models`, `model.mesh`, `model_zoom`, `model_turn`, and `model_pan` under `#[cfg(feature = "models-3d")]` with zero remaining `models-3d` compile errors when disabled.
- **Modified** `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/crates/ui/src/shell.rs`, `fullscreen.rs`, `chooser.rs`, `finishing.rs` — isolated `desktop-host` (`shell.rs:6946-6959` window decorations, `idle_inhibit` RAII guard replacing `window.set_idle_inhibited`, decoupled `ForeignParent` from `gpui::ForeignParent`, removed `WindowOptions::foreign_parent`).

### C. `gpui-fast 0.1.25` Manifest Migration & `nsh-platform-gpui` Adaptation
- **Modified** 4 manifests + 2 lockfiles to resolve exclusively to `gpui-fast 0.1.25` / `gpui-fast-platform 0.1.25` (Linux-only `wayland`/`x11`, zero macOS Vulkan/Wayland/X11 leakage):
  - `/Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml` & `Cargo.lock`
  - `/Users/glow/Base/Code/Freya/Wulfperl/embed/Cargo.lock`
  - `/Users/glow/Base/Code/Freya/Wulfperl/embed/skwir-macos-view/Cargo.toml` (`default-features = false` on `skwir`, `skwir-ui`)
  - `/Users/glow/Base/Code/Freya/Wulfperl/embed/skwir-nsh-host/Cargo.toml` (`default-features = false` on `skwir`, `skwir-ui`)
  - `/Users/glow/Base/Code/Freya/Wulfperl/embed/vendor/nsh-platform-gpui/Cargo.toml`
- **Modified** 12 files in `/Users/glow/Base/Code/Freya/Wulfperl/embed/vendor/nsh-platform-gpui/src/`:
  - `app.rs`, `beyond.rs`, `canvas.rs`, `chrome.rs`, `chrome/menus.rs`, `events.rs`, `native.rs`, `render.rs`, `system.rs`, `text.rs`, `text_input/layout.rs`, `window.rs` — resolved all 22 `gpui-fast 0.1.25` API compatibility errors.

---

## 2. Verification Evidence

Common environment used for all Cargo runs:
```bash
export PATH="/opt/homebrew/opt/rustup/bin:/opt/homebrew/bin:/Users/glow/.cargo/bin:$PATH"
export CARGO_HOME=/Users/glow/.cargo
export RUSTUP_HOME=/Users/glow/.rustup
export RUSTUP_TOOLCHAIN=stable
export RUSTC_WRAPPER=""
export CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target
```

| Check | Command | Exit Code | Result |
| --- | --- | --- | --- |
| `nsh-platform-gpui` compile on `gpui-fast 0.1.25` | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/embed/Cargo.toml -p nsh-platform-gpui --no-default-features --features runtime-shaders,js` | `0` | **PASS** (`Checking nsh-platform-gpui v0.11.1 ... Finished dev profile [unoptimized]`) |
| `skwir-core` compile (zero GPUI/3D/Linux deps) | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-core` | `0` | **PASS** (`Finished dev profile [unoptimized]`) |
| `skwir-platform` clipboard URL encoding unit test | `cargo test --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-platform clipboard_files::imp::tests::file_urls_keep_a_name_byte_for_byte` | `0` | **PASS** (`1 passed; 0 failed`, 0 warnings in `skwir-platform`) |
| `cargo tree` dependency audit (`skwir-core`, `skwir-ui --no-default-features`, `skwir --no-default-features`, `nsh-platform-gpui`, `skwir-macos-view`, `skwir-nsh-host`) | `cargo tree --manifest-path ...` | `0` | **PASS** — resolves exclusively to `gpui-fast 0.1.25`, `gpui-fast-platform 0.1.25`, `gpui-fast-macos 0.1.25`, `gpui-fast-apple 0.1.25`, `gpui-fast-macros 0.1.25`, `gpui-fast-scheduler 0.1.25`; **0** occurrences of `skwir-plugin-models`, `wayland`, `x11`, or `vulkan` |
| `skwir-ui --no-default-features` compile audit | `cargo check --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-ui --no-default-features` | `101` | **BLOCKED (245 errors)** — `ZERO_MODELS3D_ERRORS`; all 245 remaining errors are Skwir's vendored Zed GPUI private patches (`vendor/patches/0001..0119`) absent from upstream `gpui-fast 0.1.25` (log: `/tmp/nsh90_skwir_ui_check_after.log`) |
| Hotspot boundary audit | `git -C /Users/glow/Base/Code/Freya/Venire status --short` | `0` | **PASS** — zero modifications to `nsh/theme.json`, `nsh/packages/venire-ui/src/index.ts`, or `nsh/migration/ledger/` |

---

## 3. Remaining Blockers (Why Not `VERIFIED`)

1. **`skwir-ui` 245 compile errors from vendored Zed GPUI private patches (`vendor/skwir/vendor/patches/0001..0119`)** — blocks `skwir-ui`, `skwir`, `skwir-macos-view`, and `skwir-nsh-host` full compilation against unmodified crates.io `gpui-fast 0.1.25`. Breakdown from `/tmp/nsh90_skwir_ui_check_after.log`:
   - Accessibility (`gpui::Live`, `aria_live`, `aria_modal`, `aria_active_descendant_for`, `aria_multiselectable`) [patches 0030, 0031] — 32 errors
   - RTL / Direction (`LayoutDirection`, `Window::layout_direction`, `TextDirection`, `TextAlign::{Start,End}`, `ScrollHandle::direction`) [patches 0069, 0075, 0081, 0084, 0088] — 30 errors
   - Rounded `ContentMask::new` / `rounded_bounds` / `corner_radii` [patch 0053] — 21 errors
   - `TextRun::position` / `RunPosition` / `HighlightStyle::position` / `InlineBox` [patches 0006, 0060] — 19 errors
   - `optional_tooltip` [patch 0011] — 9 errors
   - Misc patched APIs: `snap_to_device_pixels` (6), `PromisedFiles`/`PromiseKeeper` (6), `element_ink`/`ground` (5), `AvailableSpace::max_size` (4), `Window::tiling` (4), `activate_window_with_token` (4), `open_window` returning `Task` (4), `FontFeatures` private tuple (4), `ExternalDragIcon` (4), `FillOptions::with_fill_rule` (3), `paint_around` (3), `key_down_event` (3), `has_active_drag_of` (3), `is_being_resized` (2), `hide_cursor_until_mouse_moves` (2), `TextSystem::font_id` (2), `KeyBinding::new_for_os` (2), `WindowOptions::tag` (1), `WindowControlArea::DragOnly` (1), `fit_content` (1), `StyledText::with_said` (1), `on_should_quit` (1), `set_key_sequence_timeout` (1), `ScrollDelta::Pages` (1).
   - **Recommended next step**: Either add a thin compatibility shim module in `skwir-ui` (e.g. extension traits + wrapper types for the non-critical patch APIs while gating desktop-only `PromisedFiles`/`ExternalDragIcon`/`activate_window_with_token` under `desktop-host`) OR decide whether to fork/patch `gpui-fast 0.1.25` for Skwir's accessibility/RTL extensions.
2. **Live `NSPasteboard` unit tests in `skwir-platform`**:
   - The 4 live `NSPasteboard::pasteboardWithName:` tests panic inside the macOS tool sandbox (`unexpected NULL returned from +[NSPasteboard pasteboardWithName:]`) because Mach IPC to `pboard` is blocked in sandboxed runs, and neither `zeron` IPC (`127.0.0.1:27654`) nor `paseo` (`127.0.0.1:6767`) daemon was listening on `glow-air`.
   - **Next step**: Once Zeron IPC or Paseo daemon is active on `glow-air`, run:
     ```bash
     CARGO_TARGET_DIR=/Users/glow/Base/Code/Freya/Venire/nsh/workbench/target cargo test --manifest-path /Users/glow/Base/Code/Freya/Wulfperl/vendor/skwir/Cargo.toml -p skwir-platform clipboard_files
     ```
3. **Shader compilation feature note**:
   - `gpui-fast-apple 0.1.25` requires `runtime-shaders` when Xcode's `xcrun metal` CLI utility is unavailable; keep `runtime-shaders` enabled in `skwir-nsh-host` / dev checks or run with full Xcode toolchain active.
