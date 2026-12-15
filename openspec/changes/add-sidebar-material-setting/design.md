# Design

## Context

See proposal.md for motivation. `venire_design_system` owns the shared side rail, Ptilo already exposes a combined desktop-sidebar/mobile-Dock customization dialog, and `venire_window_chrome` owns desktop window styling. FlClash's full `plugins/rust_api` is not the integration boundary. Extract only the macOS and Windows material operations into a small Rust crate under `venire_window_chrome`, with a narrow FRB API for support probing and applying/removing an effect. Pass the existing window identity from `window_manager` so Windows does not require FlClash's full runner message bridge. Preserve the upstream macOS glass→blur and Windows Mica→blur policy, tint behavior, and safe no-effect fallback. Record the FlClash source commit and license notices beside the extracted implementation. Keep platform-specific dependencies target-gated so mobile builds do not compile them.

## Goals / Non-Goals

**Goals:** persist one opt-in preference, use FlClash's maintained native material policy through the shared window package, and reveal it only beneath the sidebar using a translucent theme surface.

**Non-Goals:** changing global page surfaces, adding arbitrary opacity/tint controls, changing mobile navigation, or claiming macOS Liquid Glass support.

## Decisions

- Extend `VenireWindowChrome` as a thin adapter over the small local material FRB contract. Preserve FlClash's observed behavior: macOS glass then blur, Windows Mica then blur, 50% theme tint, and no-effect fallback. The policy is app-level upstream code, so port only the focused behavior into this shared adapter and cover it with tests.
- Keep the persisted preference in Ptilo's existing settings store under one appearance key, defaulting to false. Apply it at app startup and immediately after a settings change.
- Extend the shared navigation customization dialog with an optional sidebar-material control. Ptilo supplies localized labels and reads/writes the existing setting store. This keeps product-specific persistence out of the shared design package.
- Pass the preference to `VenireSidebar`. Only the normal rail surface becomes a half-alpha theme surface when enabled. Overlay rails and all other surfaces remain unchanged.
- Use only `en_US` and `zh_CN` Slang sources for new user-facing text.

## Risks / Trade-offs

- [Extracted native operations depend on host window identity and platform availability] → Resolve the host window through the existing `window_manager` API, restrict Rust native dependencies to macOS/Windows targets, and keep unsupported platforms on the opaque no-effect path.
- [Native material is window-wide] → Keep all surrounding Flutter surfaces opaque and make only the sidebar surface translucent.

## Migration Plan

No data migration is needed. The absent preference reads as false. Rollback removes the setting and asks the upstream window API to apply `none`.
