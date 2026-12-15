# Design

## Context

See proposal.md for motivation. `venire_design_system` owns the shared side rail, Ptilo already exposes a combined desktop-sidebar/mobile-Dock customization dialog, and `venire_window_chrome` owns desktop window styling. `window_manager 0.7.2` re-exports `nativeapi`'s `VisualEffect` and current-window APIs. FlClash's app-level material orchestration is not independently consumable as a package.

## Goals / Non-Goals

**Goals:** persist one opt-in preference, apply native material through the existing shared window package, and reveal it only beneath the sidebar using a translucent theme surface.

**Non-Goals:** changing global page surfaces, adding arbitrary opacity/tint controls, changing mobile navigation, or claiming macOS Liquid Glass support.

## Decisions

- Extend `VenireWindowChrome` with a safe material application API. Use macOS `blur`, Windows `mica` with `blur` fallback, and no material elsewhere. A false return or platform exception resolves to `none`.
- Keep the persisted preference in Ptilo's existing settings store under one appearance key, defaulting to false. Apply it at app startup and immediately after a settings change.
- Extend the shared navigation customization dialog with an optional sidebar-material control. Ptilo supplies localized labels and reads/writes the existing setting store. This keeps product-specific persistence out of the shared design package.
- Pass the preference to `VenireSidebar`. Only the normal rail surface becomes a half-alpha theme surface when enabled. Overlay rails and all other surfaces remain unchanged.
- Use only `en_US` and `zh_CN` Slang sources for new user-facing text.

## Risks / Trade-offs

- [The native effect can be unsupported by an OS version, window type, or system accessibility setting] → Query supported effects, catch native failures, and resolve to `none` while retaining opaque fallback.
- [Native material is window-wide] → Keep all surrounding Flutter surfaces opaque and make only the sidebar surface translucent.
- [The installed native API has no macOS `glass` effect] → Use its native blur effect on macOS and document that this does not claim FlClash's macOS 26 Glass appearance.

## Migration Plan

No data migration is needed. The absent preference reads as false. Rollback removes the setting and restores the native effect to `none`.
