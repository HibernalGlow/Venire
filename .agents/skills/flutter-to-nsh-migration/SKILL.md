---
name: flutter-to-nsh-migration
description: Drive Rust-first, component-first 1:1 Flutter-to-NSH UI and component migration for Venire (Rossi and Ptilo) using single-source NSH theme.json, standardized high-reuse @venire/ui components (gradually Rust-migratable), shared Rust/JVM backend reuse without rewriting core logic or adding extra QuickJS/codegen, Zeron-first local verification (Paseo secondary fallback), and 1:1 side-by-side screenshot verification. Use when migrating high-reuse Flutter components or pages to NSH, extracting Flutter AST/IR, standardizing @venire/ui components, wiring shared Rust/Ptilo bridges, or auditing 1:1 visual parity and migration ledgers.
allowed-tools: client
---

# Flutter to NSH Migration

Replicate Ptilo and Rossi Flutter components and pages into `Venire/nsh/` under a **Rust-first, component-first, TSX-replaceable** architecture: prioritize high-reuse standardized components first so every screen is composed purely from `@venire/ui`, share a single `theme.json` across TSX and Rust, reuse existing Rust/JVM backend kernels untouched, and gate completion on real 1:1 side-by-side screenshots.

## When to Use

- Migrating high-reuse Flutter UI components to `@venire/ui` and standardizing call sites while deleting redundant inline code.
- Replicating Ptilo or Rossi Flutter screens into `Venire/nsh/` while keeping Rossi and Ptilo product pages decoupled.
- Extracting Flutter widget structure, state, routes, and bridge calls via Dart AST/IR before scaffolding NSH TSX.
- Wiring NSH pages to existing `core/rossi_rust`, `vendor/ptilo/rust`, or `bridges/ptilo_bridge` without rewriting backend logic.
- Running 1:1 Flutter vs NSH visual parity audits and updating migration ledgers.

## Core Principles

1. **Rust-first, TSX-replaceable, zero extra QuickJS or codegen**: Core business logic, files, storage, and image processing stay in Rust. NSH + TSX is the active UI layer; do not introduce a new QuickJS engine or build a Rust-to-TS code generator. Stable high-reuse components can graduate into Rust (`rossi-ui` / `venire-ui` crates) later without touching core Rust or theme definitions.
2. **Single-source `theme.json`**: Maintain one `nsh/theme.json` consumed by both TSX (`token()` / Tailwind) and Rust (`theme()`), eliminating manual theme synchronization.
3. **Component-first migration**: Migrate high-reuse UI components first (`VenireSurface`, `VenireToolbar`, `VenireSectionHeader`, `VenirePillButton`, `VenireBadge`, `VenireCard`, `VenirePopover`, `VenireEmptyState`, etc.), normalize their props, and remove redundant inline markup so every screen is assembled cleanly from standardized components.
4. **Shared foundation, decoupled product pages**: Rossi and Ptilo share `theme.json`, `@venire/ui` component specs, data contracts, and suitable Rust core capabilities, while each keeps its own pages, business components, and product interactions.
5. **Local execution priority**: Use **Zeron** (`/Users/glow/.local/zeron-cli/zeron`) as the primary local terminal/screenshot runner; use **Paseo** strictly as the secondary fallback when Zeron is unavailable. Keep Rust build targets offloaded to `/Volumes/BOX/rossi-target`.

## Steps

### 1. Prioritize and Standardize High-Reuse Components (`@venire/ui`)

- Inventory repeated Flutter widgets first (from `Venire-NSH-Lab` or Dart AST scans).
- Implement or wrap each high-reuse primitive once inside `nsh/packages/venire-ui/` (wrapping `nsh-ui` where appropriate and overriding tokens from `nsh/theme.json`).
- Enforce single-entrypoint imports (`@venire/ui` only; forbid direct `nsh-ui` imports in pages) and clean up duplicate inline styles as each screen adopts the component.

### 2. Extract Flutter AST and Page IR (Framework First)

- Extract a compact **Page and Behavior IR** from Flutter source (`vendor/ptilo/flutter/lib/` or `flutter/modules/`): routes, tabs, state fields, verified Rust/JVM RPC/bridge calls, overlays, and empty/loading/error states.
- Adapt mobile `showModalBottomSheet` patterns to desktop Anchored Popovers or non-modal inspector drawers (`bottomSheetDisallowed: true`).
- Route high-resolution reader canvases to the native Wulfperl/GPUI viewport instead of plain TSX `<img>` nodes.

### 3. Compose Pages and Wire Shared Backend Kernels

- Compose each Rossi or Ptilo page in TSX strictly from standardized `@venire/ui` components and product-local modules.
- Bind actions directly to existing `PtiloBackendRouter` RPCs (`bridges/ptilo_bridge`) and Wulfperl's 7 unified Rust contracts (`MediaSource`, `MediaEntry`, `MediaPage`, `ReaderSession`, `ThumbnailRequest`, `PrefetchRequest`, `ReaderPosition`).
- Keep long-running background tasks in the persistent Rust Host so closing a desktop window disconnects only the UI client and reopening restores state.

### 4. Run Headless Tests and 1:1 Side-by-Side Screenshot Verification

- Run `nsh test` to verify bundling, fine-grained signal reactivity, and interactive state transitions.
- Capture real Flutter baseline screenshots and real NSH desktop screenshots (`nsh test --target macos` via Zeron, falling back to Paseo only if Zeron is unavailable) under identical fixture data, viewport dimensions, locale, and both themes (`calm_m3e` and `energy`).
- Audit layout geometry, spacing, typography, contrast, EnergyUI neutral-ink resting chrome, and interactive states side-by-side, separating intentional desktop deltas from regressions.

### 5. Update Migration Ledger and Enforce Gates

- Mark a component or page `VERIFIED` **only** when bridge tests, headless tests, and real 1:1 side-by-side screenshots all pass. Report counts as `VERIFIED / TOTAL`.
- Keep per-page fallback to `flutter/` intact until desktop acceptance passes; keep mobile production traffic on `flutter/` until `nsh-ui` and native runtime checks pass on real Android/iOS devices.

## Gotchas

- Never mark AST-scaffolded or headless-only pages as `VERIFIED` before real 1:1 side-by-side screenshots pass.
- Do not couple Rossi and Ptilo product page trees into one monolith; share tokens, `@venire/ui`, data contracts, and Rust core instead.
- Do not let Rust builds land on internal SSD or `/tmp`; always use `CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`.
- Remember NSH fine-grained signals require reactive getter expressions inside JSX rather than top-level one-shot `const` snapshots.
