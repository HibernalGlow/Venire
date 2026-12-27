---
name: flutter-to-nsh-migration
description: Drive Rust-first, atomic component-first Flutter-to-NSH UI, shape-system, and motion migration for Venire (Rossi and Ptilo) using single-source NSH theme.json, official NSH skills (nsh + nsh-design-guides), fresh timestamp-verified Flutter baselines, 4-panel >=95% pixel-parity composites, keyframe filmstrip motion verification, Zeron-first local execution (Paseo secondary fallback), and shared Rust/JVM backend reuse without extra QuickJS/codegen. Use when migrating Flutter components or pages to NSH, auditing visual/motion parity, building @venire/ui primitives, or coordinating parallel component rewrite waves.
---
# Flutter to NSH Migration

Replicate Ptilo and Rossi Flutter components and pages into `Venire/nsh/` under a **Rust-first, atomic component-first, TSX-replaceable** architecture: decompose directly from latest Dart source, verify every component across its full state/shape/theme matrix against fresh timestamp-checked Flutter baselines (`>= 95%` parity), verify animations via Motion Inventory + Keyframe Filmstrips, reuse Rust/JVM kernels untouched, and run locally via Zeron CLI.

## Architecture & Tooling Rules

1. **Rust-first, TSX-replaceable, zero extra QuickJS/codegen**: Core business logic, storage, and media processing stay in Rust (`CARGO_TARGET_DIR=/Volumes/BOX/rossi-target`). NSH 0.11 + TSX is the UI layer; stable `@venire/ui` primitives graduate to Rust (`rossi-ui`/`venire-ui`) gradually without rewriting core logic or theme tokens.
2. **Single-source `nsh/theme.json`**: Shared by TSX (`token()` / Tailwind) and Rust (`theme()`). Rossi and Ptilo share `theme.json`, `@venire/ui`, data contracts, and suitable Rust core modules while keeping product pages decoupled.
3. **Official NSH Skills + MCP First**: Pair this skill with `longbridge/nsh` official skills (`nsh` + `nsh-design-guides`) and NSH MCP (`nsh.dev/docs/mcp/`). Avoid generic React/Flutter skills that hallucinate DOM/Node APIs unsupported by NSH.
4. **Local Runner Priority**: Always use **Zeron CLI** (`/Users/glow/.local/zeron-cli/zeron mcp`) as primary local runner for NSH tests/builds/screenshots; use **Paseo** strictly as secondary fallback. Run Python Pillow scripts (`compare_parity.py`) with local managed `python3` if Zeron's system python lacks Pillow.

## Mandatory 5-Step Atomic Workflow

### 1. Timestamp Freshness Audit (Before Any Visual Work)
- Run `git log -1 --format="%ci %h %s"` on the target Dart source files and compare against any existing golden screenshot's modification time.
- **If code is newer than the golden screenshot, NEVER use the stale screenshot.** Render a fresh Flutter baseline directly from live Dart source via a focused widget test (with real macOS `PingFang SC` font, 2× Retina DPR) inside `flutter/packages/venire_design_system` (~5s), save PNGs to `nsh/migration/screenshots/flutter_latest/`, and delete the temporary `_tmp_*.dart` test immediately so `flutter/` and `vendor/` stay clean.

### 2. Source-First Atomic Decomposition (`@venire/ui`)
- Read the actual Dart implementation (constants, `EdgeInsets`, radii, `LinearGradient` stops, `M3EShapeKind` polygons, `VenireEnergyTokens`, `VenireEnergyOverlapBadge`, `AnimationController`/`SpringDescription`) — never eyeball from screenshots.
- Split complex widgets into single-responsibility atomic components in `nsh/packages/venire-ui/src/components/` (e.g. `VenireSidebar` → `WorkspaceHeader`, `GroupHeader`, `NavItem`, `WorkspaceQuickStrip`, `FooterRow`, `VenireGlyph`, `VenireWorkspaceEmblem`, `VenireEnergyOverlapBadge`).
- Enforce single-entrypoint imports (`@venire/ui` only in pages).

### 3. Full State & Mode Matrix Verification (`>= 95%` Parity Gate)
Never verify only one default state. Every component showcase (`nsh/workbench/<Component>Showcase.tsx` + `.test.tsx`) must cover all relevant states:
- **Themes**: Energy Dark + Energy Light (and Calm M3E where applicable).
- **Layout & Shape Modes**: Expanded + Collapsed (e.g. `220px` vs `64px` sidebar), **M3E Shape System / Background Shapes (`Overlap` / `M3EShapeKind`) ON vs OFF**, Selected / Unselected / Hover / Active.
- **4-Panel Composite (`migration/tools/compare_parity.py`)**: Generate `Flutter Latest | NSH 0.11 | 50/50 Alpha Overlay | 4× Amplified Diff Heatmap` at identical Retina dimensions.
- **Acceptance Bar**: **`Match(<=12px) >= 95%`** (visual parity; stop chasing sub-pixel macOS font-hinting noise once geometry, colors, shapes, and typography align at >=95%).

### 4. Motion Inventory & Keyframe Filmstrip Verification
- Extract a **Motion Inventory** from Dart for every animated component: `{ trigger, property, durationMs, curveOrSpring, interruptible }`.
- Implement using NSH native transitions/springs/shaders per `nsh-design-guides`.
- **Verify motion deterministically**: Capture **Keyframe Filmstrips** at fixed timestamps (`t = 0, 40, 80, 120, 200, 300ms`) from Flutter (`tester.pump(Duration(milliseconds: t))`) and NSH animation ticks, stitch Flutter (top row) vs NSH (bottom row) into one PNG to verify exact curve/geometry alignment, and supplement with short `.mp4`/`.gif` captures for spring interruption and fluidity review.

### 5. Page Composition, Shared Backend & Ledger Gates
- Compose pages strictly from verified `@venire/ui` components and bind directly to existing `PtiloBackendRouter` / `core/rossi_rust` contracts.
- Adapt mobile `showModalBottomSheet` to desktop Anchored Popovers / non-modal drawers; route high-res reader canvases to native Wulfperl/GPUI viewports.
- Mark `VERIFIED` in the migration ledger only after headless tests, state-matrix 4-panel composites (`>=95%`), and motion filmstrips pass. Never `git commit` without explicit user request.

## NSH 0.11 Hard-Won Gotchas

- **JSX Signal Reactivity**: Write `class={`... ${signal()}`}` and `{signal() ? <View /> : null}` directly in JSX. **NEVER** double-wrap in `class={() => ...}` or `{() => ...}` — NSH's compiler already tracks reactive expressions, and double-wrapping passes a raw function object that silently drops styles/children.
- **2D `<Canvas>`**: Full HTML5 Canvas 2D API (`createLinearGradient`, `roundRect`, `bezierCurveTo`, `clip`, `fill`, `stroke`) works natively at Retina DPI in NSH 0.11 — use it for vector glyphs (`VenireGlyph`), M3E expressive shapes (`M3EShapeKind`), 3-stop `selectionWash` gradients, and 1+1=3 overlapping badges.
- **Repo Hygiene**: All NSH files live under `Venire/nsh/`. Keep owned files `<= 1000` lines and leave `flutter/` and `vendor/` untouched.
